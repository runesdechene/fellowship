/**
 * QUOI     — tests de lib/plan.ts : statut Pro, badge Certifié, facturation.
 * POURQUOI — toute la règle du gratuit se vérifie ici ; les écrans ne font que la lire.
 */
import { describe, expect, it } from 'vitest'
import { billingAction, devOverride, isCertified, isPro } from './plan'

const now = new Date(2026, 9, 8, 12) // 8 octobre 2026
const entity = (
  fields: Partial<{ plan: string; comped_pro_until: string; verified: boolean }>,
) => ({
  plan: fields.plan ?? 'free',
  comped_pro_until: fields.comped_pro_until ?? null,
  verified: fields.verified ?? false,
})

describe('isPro', () => {
  it('une enseigne qui paie est Pro', () => {
    expect(isPro(entity({ plan: 'pro' }), now)).toBe(true)
  })
  it('un Pro offert qui court encore est Pro', () => {
    expect(isPro(entity({ comped_pro_until: '2026-11-01T00:00:00Z' }), now)).toBe(true)
  })
  it('un Pro offert expiré hier ne l’est plus', () => {
    expect(isPro(entity({ comped_pro_until: '2026-10-07T00:00:00Z' }), now)).toBe(false)
  })
  it('un compte personnel est gratuit', () => {
    expect(isPro(null, now)).toBe(false)
  })
})

describe('isCertified', () => {
  it('Pro ou certifié à la main', () => {
    expect(isCertified(entity({ plan: 'pro' }), now)).toBe(true)
    expect(isCertified(entity({ verified: true }), now)).toBe(true)
    expect(isCertified(entity({}), now)).toBe(false)
  })
})

describe('devOverride', () => {
  it('?plan=free force le gratuit en développement', () => {
    expect(devOverride('?plan=free', true)).toBe('free')
  })
  it('sans effet en production', () => {
    expect(devOverride('?plan=free', false)).toBeNull()
  })
  it('sans paramètre, rien', () => {
    expect(devOverride('', true)).toBeNull()
  })
})

describe('billingAction', () => {
  it('un compte personnel ne paie rien', () => {
    expect(billingAction(null)).toBe('none')
  })
  it('un abonnement Stripe en cours se gère dans l’espace Stripe', () => {
    expect(billingAction({ subscription_status: 'active' })).toBe('portal')
    expect(billingAction({ subscription_status: 'trialing' })).toBe('portal')
    expect(billingAction({ subscription_status: 'past_due' })).toBe('portal')
  })
  it('un Pro offert, sans abonnement, peut s’abonner : rien à gérer chez Stripe', () => {
    expect(billingAction({ subscription_status: null })).toBe('checkout')
    expect(billingAction({ subscription_status: 'canceled' })).toBe('checkout')
  })
})
