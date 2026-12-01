/**
 * QUOI     — tests de lib/reporting-flux.ts : la place des barres d'un pont et le titre de la page.
 * POURQUOI — une barre mal placée ferait lire un faux pont.
 */
import { describe, expect, it } from 'vitest'
import { type Flux, fluxHeadline, placeSteps } from './reporting-flux'

const flux = (ecarts: { message: string; alerte: boolean }[]): Flux => ({
  sources: [{ source: 'Shopify', pas: [{ cle: 'vendu', montant: 100 }], ecarts }],
  jours: [],
  compte: { ht: 0, tva: 0, hors: 0 },
  bloquees: 0,
})

describe('placeSteps', () => {
  it('part de zéro pour un total, du cumul pour un pas', () => {
    const placed = placeSteps(
      [
        { cle: 'vendu', montant: 100 },
        { cle: 'attente', montant: -40 },
        { cle: 'avant', montant: 20 },
        { cle: 'encaisse', montant: 80 },
      ],
      100,
    )
    expect(placed.map((step) => [step.left, step.width])).toEqual([
      [0, 100],
      [60, 40],
      [60, 20],
      [0, 80],
    ])
  })
})

describe('fluxHeadline', () => {
  it('dit les alertes d’abord, et le centime sans alarmer', () => {
    expect(fluxHeadline('novembre', flux([]))).toBe('Novembre tombe juste.')
    expect(fluxHeadline('novembre', flux([{ message: 'x', alerte: false }]))).toBe(
      'Novembre tombe juste, au centime près.',
    )
    expect(fluxHeadline('novembre', flux([{ message: 'x', alerte: true }]))).toBe(
      'Un écart attend ton regard.',
    )
  })
})
