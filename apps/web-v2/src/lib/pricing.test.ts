/**
 * QUOI     — tests de lib/pricing.ts : les libellés de la carte Pro.
 * POURQUOI — les prix affichés doivent être ceux que Stripe facture.
 */
import { describe, expect, it } from 'vitest'
import { proPriceLines, subscriptionPrice } from './pricing'

describe('proPriceLines', () => {
  it('le prix annuel, et son équivalent mensuel', () => {
    expect(proPriceLines()).toEqual({
      big: '49 €',
      unit: 'HT / an',
      note: 'Soit 4,08 € HT par mois, en un seul paiement',
    })
  })
})

describe('subscriptionPrice', () => {
  it('le rythme, jamais un montant que seul Stripe connaît', () => {
    expect(subscriptionPrice('year')).toBe('Facturé chaque année')
    expect(subscriptionPrice('month')).toBe('Facturé chaque mois')
  })
})
