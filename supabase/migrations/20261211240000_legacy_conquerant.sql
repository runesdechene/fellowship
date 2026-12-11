-- POURQUOI — décision finale (Uriel, 11/12/2026) : les anciens prix restent en Legacy dans Stripe,
-- et tous leurs abonnés sont Conquérant. Les annuels le sont déjà (20261211170000) ; les deux
-- mensuels (9,99 € HT par mois) gardent leur abonnement et y passent aussi.
update public.entities
set formule = 'conquerant'
where billing_interval = 'month'
  and subscription_status in ('active', 'trialing', 'past_due');
