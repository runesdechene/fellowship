/**
 * QUOI     — tests de lib/pricing.ts : les prix des deux formules, HT et TTC.
 * POURQUOI — les prix affichés doivent être ceux que Stripe facture.
 */
import { describe, expect, it } from 'vitest'
import { PRICES, priceLines, subscriptionPrice, taxFrom } from './pricing'

describe('priceLines', () => {
  it('Éclaireur : le mois en gros, l’année facturée dessous', () => {
    expect(priceLines('eclaireur', 'HT')).toEqual({
      big: '4,10 €',
      unit: 'HT / mois',
      note: 'Facturé 49,17 € HT par an',
    })
    expect(priceLines('eclaireur', 'TTC').note).toBe('Facturé 59 € TTC par an')
  })
  it('Conquérant : 8,26 € HT ou 9,92 € TTC par mois', () => {
    expect(priceLines('conquerant', 'HT').big).toBe('8,26 €')
    expect(priceLines('conquerant', 'TTC')).toEqual({
      big: '9,92 €',
      unit: 'TTC / mois',
      note: 'Facturé 119 € TTC par an',
    })
  })
  it('le HT donne le TTC avec la TVA à 20 %, comme le calcule Stripe', () => {
    for (const formule of ['eclaireur', 'conquerant'] as const) {
      expect(Math.round(PRICES[formule].HT * 1.2)).toBe(PRICES[formule].TTC)
    }
  })
})

describe('taxFrom', () => {
  it('hors taxes par défaut', () => {
    expect(taxFrom(null)).toBe('HT')
    expect(taxFrom('ttc')).toBe('TTC')
  })
})

describe('subscriptionPrice', () => {
  it('le rythme, jamais un montant que seul Stripe connaît', () => {
    expect(subscriptionPrice('year')).toBe('Facturé chaque année')
    expect(subscriptionPrice('month')).toBe('Facturé chaque mois')
  })
})
