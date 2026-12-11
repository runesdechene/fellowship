/**
 * QUOI     — le statut Pro d'une enseigne, son badge Certifié et la facturation.
 * POURQUOI — une seule règle, lue par tous les écrans (Dev.md, 07/10/2026) : le Pro vit sur
 *            l'enseigne ; en gratuit, seule la DÉCOUVERTE est bornée (lib/explorer.ts) : ses propres
 *            dates se posent et se voient sans limite (Uriel, 01/12/2026).
 */
export interface PlanFields {
  plan: string | null
  comped_pro_until: string | null
  verified: boolean | null
}

export function isPro(entity: PlanFields | null, now: Date): boolean {
  if (!entity) return false
  if (entity.plan === 'pro') return true
  return entity.comped_pro_until !== null && new Date(entity.comped_pro_until) > now
}

/** Conquérant : payant, sur la formule haute. Les Bilans lui sont réservés (Uriel, 11/12/2026). Un
 *  Pro offert (parrainage, mois offerts) reste en Éclaireur. */
export function isConquerant(
  entity: (PlanFields & { formule: string }) | null,
  now: Date,
): boolean {
  return isPro(entity, now) && entity?.formule === 'conquerant'
}

export function isCertified(entity: PlanFields | null, now: Date): boolean {
  return isPro(entity, now) || entity?.verified === true
}

/** `?plan=free` force le gratuit pour tester — en développement seulement. */
export function devOverride(search: string, isDev: boolean): 'free' | null {
  if (!isDev) return null
  return new URLSearchParams(search).get('plan') === 'free' ? 'free' : null
}

/** Les états Stripe d'un abonnement en cours — ceux qui se gèrent dans l'espace Stripe. */
export const SUBSCRIBED = ['active', 'trialing', 'past_due']

/** Les états d'un abonnement resté en plan : plus de Pro, mais encore ouvert chez Stripe (impayé
 *  au bout des relances, premier paiement jamais abouti, essai fini sans carte). S'abonner de
 *  nouveau le ferme (stripe-checkout-session). */
export const SUSPENDED = ['unpaid', 'incomplete', 'paused']

/**
 * Le geste de facturation de la page de l'offre : s'abonner, gérer son abonnement, ou rien
 * (compte personnel). Un Pro offert par le parrainage n'a pas d'abonnement Stripe : il s'abonne,
 * il n'a rien à « gérer ».
 */
export function billingAction(
  entity: { subscription_status: string | null } | null,
): 'checkout' | 'portal' | 'none' {
  if (!entity) return 'none'
  return entity.subscription_status && SUBSCRIBED.includes(entity.subscription_status)
    ? 'portal'
    : 'checkout'
}
