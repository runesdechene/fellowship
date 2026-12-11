-- POURQUOI : deux formules payantes depuis le 11/12/2026 (Uriel) : Éclaireur (49 € TTC/an) et
--   Conquérant (99 € TTC/an, prix de lancement). `plan` ne dit que payant ou gratuit ; `formule`
--   dit laquelle. Elle ne s'écrit que côté serveur (le webhook Stripe, d'après le prix payé) :
--   un membre ne doit pas pouvoir se passer Conquérant, d'où la ligne ajoutée au trigger.
-- Purement additif : le code déployé ne lit pas cette colonne. Tout abonné existant part en
--   Éclaireur ; les anciens annuels passent en Conquérant lors de la bascule Stripe.
-- protect_entity_plan : définition reprise entière du live (11/12/2026), seule la ligne formule s'ajoute.

alter table public.entities
  add column formule text not null default 'eclaireur'
  check (formule in ('eclaireur', 'conquerant'));

CREATE OR REPLACE FUNCTION public.protect_entity_plan()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
BEGIN
  IF auth.uid() IS NOT NULL THEN
    IF NEW.plan IS DISTINCT FROM OLD.plan THEN
      NEW.plan := OLD.plan;
    END IF;
    IF NEW.comped_pro_until IS DISTINCT FROM OLD.comped_pro_until AND NOT is_admin() THEN
      NEW.comped_pro_until := OLD.comped_pro_until;
    END IF;
    IF NEW.is_ambassador IS DISTINCT FROM OLD.is_ambassador AND NOT is_admin() THEN
      NEW.is_ambassador := OLD.is_ambassador;
    END IF;
    NEW.stripe_customer_id := OLD.stripe_customer_id;
    NEW.stripe_subscription_id := OLD.stripe_subscription_id;
    NEW.subscription_status := OLD.subscription_status;
    NEW.billing_interval := OLD.billing_interval;
    NEW.current_period_end := OLD.current_period_end;
    NEW.trial_end := OLD.trial_end;
    NEW.discount_end := OLD.discount_end;
    NEW.discount_label := OLD.discount_label;
    NEW.paid_by_user := OLD.paid_by_user;
    NEW.cancel_at := OLD.cancel_at;
    NEW.formule := OLD.formule;
  END IF;
  RETURN NEW;
END;
$function$;
