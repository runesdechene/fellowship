-- POURQUOI — les anciens abonnés annuels (99,90 € HT, jusqu'à 150 € TTC) passent en Conquérant sans
-- rien payer de plus jusqu'à la fin de leur période (Uriel, 11/12/2026). Le webhook le fait seul à
-- leur prochain événement Stripe (Conquérant = montant ≥ 99 €) ; ceci les y met tout de suite.
-- À cette date, aucun abonnement annuel au nouveau prix n'existe : tous les annuels actifs sont anciens.
update public.entities
set formule = 'conquerant'
where billing_interval = 'year'
  and subscription_status in ('active', 'trialing', 'past_due');
