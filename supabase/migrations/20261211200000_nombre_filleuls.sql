-- POURQUOI — le badge Ambassadeur de la vitrine affiche le nombre d'exposants ramenés, et
-- disparaît à zéro (Uriel, 11/12/2026). `referrals` n'a aucune politique (lisible par personne) :
-- cette fonction n'en rend que le compte, à tout visiteur, sans dire qui.
create or replace function public.nombre_filleuls(p_entity_id uuid)
returns integer
language sql
stable
security definer
set search_path to 'public'
as $$
  select count(*)::integer from referrals where parrain_entity_id = p_entity_id
$$;

revoke execute on function public.nombre_filleuls(uuid) from public;
grant execute on function public.nombre_filleuls(uuid) to anon, authenticated;
