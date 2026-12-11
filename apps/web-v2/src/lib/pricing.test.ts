/**
 * QUOI     — tests de lib/pricing.ts : les libellés de la carte Pro.
 * POURQUOI — les prix affichés doivent être ceux que Stripe facture.
 */
import { describe, expect, it } from 'vitest'
import { PRICE_YEARLY, proPriceLines, subscriptionPrice } from './pricing'

describe('proPriceLines', () => {
  it('le prix TTC, et le HT que Stripe facture', () => {
    expect(proPriceLines()).toEqual({
      big: '49 €',
      unit: 'TTC / an',
      note: 'Soit 40,83 € HT, en un seul paiement',
    })
  })
  it('le HT donne bien 49 € avec la TVA à 20 %', () => {
    expect(Math.round(PRICE_YEARLY.ht * 1.2)).toBe(PRICE_YEARLY.ttc)
  })
})

describe('subscriptionPrice', () => {
  it('le rythme, jamais un montant que seul Stripe connaît', () => {
    expect(subscriptionPrice('year')).toBe('Facturé chaque année')
    expect(subscriptionPrice('month')).toBe('Facturé chaque mois')
  })
})
