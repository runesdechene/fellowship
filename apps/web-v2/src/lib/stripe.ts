/**
 * QUOI     — ouvrir le paiement Stripe ou l'espace de gestion de l'abonnement, depuis la V2.
 * POURQUOI — les fonctions serveur existent (stripe-checkout-session, stripe-portal-link) ;
 *            elles ramènent l'exposant sur /pro.
 * ATTENTION — le statut Pro n'arrive en base que par le webhook, quelques secondes après le
 *            paiement : le retour relit l'identité, au plus MAX_POLLS fois (nextPoll).
 */
import { sirenDigits, type BillingDraft } from './billing'
import type { Formule } from './pricing'
import { supabase } from './supabase'

export type CheckoutOutcome =
  { kind: 'redirect'; url: string } | { kind: 'portal' } | { kind: 'billing' } | { kind: 'error' }

interface FunctionReply {
  url?: string
  portal?: boolean
  billing_required?: boolean
  error?: string
}

/** La réponse de stripe-checkout-session : partir vers Stripe, ouvrir l'espace, ou échouer. */
export function checkoutOutcome(data: FunctionReply | null): CheckoutOutcome {
  if (data?.portal) return { kind: 'portal' }
  if (data?.billing_required) return { kind: 'billing' }
  if (data?.url) return { kind: 'redirect', url: data.url }
  return { kind: 'error' }
}

const MAX_POLLS = 8
export const POLL_EVERY_MS = 2000

/** Après le paiement : arrêter (Pro arrivé), relire encore, ou abandonner sans boucler. */
export function nextPoll(attempt: number, pro: boolean): 'stop-pro' | 'wait' | 'stop-late' {
  if (pro) return 'stop-pro'
  return attempt >= MAX_POLLS ? 'stop-late' : 'wait'
}

export async function openPortal(entityId: string): Promise<void> {
  const response = await supabase.functions.invoke<FunctionReply>('stripe-portal-link', {
    body: { entityId },
  })
  const url = response.error ? null : response.data?.url
  if (!url) throw new Error('portal')
  window.location.assign(url)
}

/** La raison sociale et le SIREN, en base et chez Stripe (propriétaire de l'enseigne seulement). */
export async function updateBilling(entityId: string, draft: BillingDraft): Promise<void> {
  const response = await supabase.functions.invoke<{ ok?: boolean }>('stripe-update-billing', {
    body: {
      entityId,
      legalName: draft.legalName.trim(),
      siren: draft.abroad ? null : sirenDigits(draft.siren),
      abroad: draft.abroad,
    },
  })
  if (response.error || !response.data?.ok) throw new Error('billing')
}

/** Part vers Stripe, ou rend 'missing-billing' : pas d'abonnement sans SIREN. */
export async function startCheckout(
  entityId: string,
  formule: Formule,
): Promise<'left' | 'missing-billing'> {
  const response = await supabase.functions.invoke<FunctionReply>('stripe-checkout-session', {
    body: { entityId, formule },
  })
  if (response.error) throw new Error('checkout')
  const outcome = checkoutOutcome(response.data)
  if (outcome.kind === 'billing') return 'missing-billing'
  if (outcome.kind === 'error') throw new Error('checkout')
  if (outcome.kind === 'portal') await openPortal(entityId)
  else window.location.assign(outcome.url)
  return 'left'
}
