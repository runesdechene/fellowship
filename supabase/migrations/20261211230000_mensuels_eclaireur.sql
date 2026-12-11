-- POURQUOI — annule 20261211220000 : c'étaient les anciens ANNUELS qu'Uriel gardait à leur prix en
-- Conquérant (déjà fait par 20261211170000). Les deux mensuels, eux, s'arrêtent à la fin de leur
-- période payée (Uriel, 11/12/2026) : ils restent en Éclaireur jusque-là.
update public.entities
set formule = 'eclaireur'
where billing_interval = 'month'
  and subscription_status in ('active', 'trialing', 'past_due');
