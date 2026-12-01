-- POURQUOI : la page Récap doit montrer, pour chaque mois, qu'il est parti (Uriel, 01/12/2026). Les
-- colonnes posées le même jour ne gardaient que le dernier envoi : envoyer décembre aurait effacé la
-- trace de novembre. Une ligne par envoi à l'expert-comptable ; l'envoi déjà fait (novembre) est repris
-- avant que les colonnes ne partent. Écrite et lue par le serveur seul ; on ajoute, on ne modifie pas.
create table public.reporting_recap_envois (
  entity_actor_id uuid not null references public.reporting_entreprises(entity_actor_id) on delete restrict,
  mois date not null check (extract(day from mois) = 1), -- le premier du mois
  envoye_a text not null,
  envoye_le timestamptz not null default now(),
  primary key (entity_actor_id, mois, envoye_le)
);

revoke all on public.reporting_recap_envois from anon, authenticated;
revoke update, delete, truncate on public.reporting_recap_envois from service_role;
alter table public.reporting_recap_envois enable row level security;

insert into public.reporting_recap_envois (entity_actor_id, mois, envoye_a, envoye_le)
select entity_actor_id, recap_envoye_mois, recap_envoye_a, recap_envoye_le
  from public.reporting_entreprises
 where recap_envoye_mois is not null and recap_envoye_a is not null and recap_envoye_le is not null;

alter table public.reporting_entreprises
  drop column recap_envoye_mois,
  drop column recap_envoye_a,
  drop column recap_envoye_le;

-- La conclusion de l'e-mail, écrite par l'enseigne, comme son introduction (même jour).
alter table public.reporting_entreprises
  add column recap_conclusion text check (length(recap_conclusion) between 1 and 2000);
