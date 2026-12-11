-- POURQUOI — les deux derniers abonnés mensuels (9,99 € HT par mois) gardent leur abonnement et
-- passent en Conquérant pour les remercier (Uriel, 11/12/2026). Le webhook fait de même à chaque
-- événement Stripe d'un abonnement mensuel ; ceci les y met tout de suite.
update public.entities
set formule = 'conquerant'
where billing_interval = 'month'
  and subscription_status in ('active', 'trialing', 'past_due');
