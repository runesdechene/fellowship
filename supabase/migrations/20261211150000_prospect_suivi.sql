-- POURQUOI — la règle de relance d'Uriel (11/12/2026) : un mail est « à relancer » SEULEMENT quand il
-- quitte « Envoyés récemment », 7 jours sans réponse après le premier mail ; une seule relance, et
-- sans réponse 7 jours plus tard la personne « n'a jamais répondu ». L'ancienne tâche cochait tout
-- dernier envoi sans réponse au bout de 5 jours, relances comprises : 44 fiches cochées.
-- La vue `prospect_suivi` dit l'état de chaque prospect, au même endroit pour la page Prospection et
-- pour la tâche du matin. `security_invoker` : elle lit sous les droits de qui l'appelle (admins).

create view public.prospect_suivi with (security_invoker = true) as
with envois as (
  select m.prospect_id,
    count(*) filter (where m.direction = 'out') as envois,
    max(coalesce(m.sent_at, m.created_at)) filter (where m.direction = 'out') as dernier_envoi,
    min(coalesce(m.sent_at, m.created_at)) filter (where m.direction = 'out') as premier_envoi,
    max(coalesce(m.received_at, m.created_at)) filter (where m.direction = 'in') as derniere_reponse,
    bool_or(m.delivery = 'rebond') as rebond
  from public.prospect_messages m
  where m.prospect_id is not null
  group by m.prospect_id
)
select p.id as prospect_id, p.name, p.brand,
  coalesce(e.envois, 0) as envois, e.dernier_envoi,
  case
    when p.user_id is not null then 'compte'
    when p.unsubscribed_at is not null then 'desinscrit'
    when coalesce(e.envois, 0) = 0 then case when p.email is null then 'injoignable' else 'a_contacter' end
    when e.derniere_reponse >= e.premier_envoi then 'a_repondu'
    when e.rebond or p.email_status = 'rebond' then 'echec'
    when e.dernier_envoi > now() - interval '7 days' then 'envoye'
    when e.envois = 1 then 'a_relancer'
    else 'jamais_repondu'
  end as etat
from public.prospects p
left join envois e on e.prospect_id = p.id;

-- La tâche du matin coche « À relancer » (filtre de la page Prospects, modèle de relance proposé)
-- selon la même règle. Un admin qui décoche retient le dernier envoi (`relance_vue_pour`, trigger
-- prospect_relance_vue) : la tâche ne le recoche pas.
create or replace function public.prospects_relancer()
 returns void
 language sql
 security definer
 set search_path to 'public'
as $function$
  update prospects p set a_relancer = true
  from (
    select distinct on (m.prospect_id) m.prospect_id, m.id
    from prospect_messages m
    where m.prospect_id is not null and m.direction = 'out'
    order by m.prospect_id, coalesce(m.sent_at, m.created_at) desc, m.id desc
  ) last, prospect_suivi s
  where last.prospect_id = p.id and s.prospect_id = p.id
    and s.etat = 'a_relancer' and not p.a_relancer
    and p.relance_vue_pour is distinct from last.id;
$function$;

-- Les fiches cochées par l'ancienne règle et que la nouvelle ne retient pas sont décochées. Sans
-- session (auth.uid() nul), le trigger ne les marque pas « vues ».
update public.prospects p set a_relancer = false
where p.a_relancer
  and not exists (select 1 from public.prospect_suivi s where s.prospect_id = p.id and s.etat = 'a_relancer');
