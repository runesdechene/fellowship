-- POURQUOI — le badge Ambassadeur est public : un parrainage marqué frauduleux ne doit pas le gonfler.
create or replace function public.nombre_filleuls(p_entity_id uuid)
returns integer
language sql
stable
security definer
set search_path to 'public'
as $$
  select count(*)::integer from referrals
  where parrain_entity_id = p_entity_id and status <> 'rejected_fraud'
$$;
