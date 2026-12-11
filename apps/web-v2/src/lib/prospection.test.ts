/**
 * QUOI     — tests de lib/prospection.ts.
 * POURQUOI — une réponse oubliée ou un mail mal adressé, c'est un exposant perdu.
 */
import { describe, expect, it } from 'vitest'
import { awaitingReply, lotFlag, morningLine, toneOf } from './prospection'

describe('awaitingReply', () => {
  it('garde les prospects dont le dernier message est reçu', () => {
    const messages = [
      { prospect_id: 'a', direction: 'in' },
      { prospect_id: 'b', direction: 'out' },
      { prospect_id: 'b', direction: 'in' },
      { prospect_id: 'a', direction: 'out' },
    ]
    expect(awaitingReply(messages).map((m) => m.prospect_id)).toEqual(['a'])
  })
})

describe('lotFlag', () => {
  it('sans prénom, puis adresse générique', () => {
    expect(lotFlag('contact@x.fr', null)).toMatch(/Sans prénom/)
    expect(lotFlag('contact@x.fr', 'Guilhem')).toMatch(/générique/)
    expect(lotFlag('julie@x.fr', 'Julie')).toBeNull()
  })
})

describe('toneOf', () => {
  it('toujours la même teinte pour le même nom', () => {
    expect(toneOf('Cardera')).toBe(toneOf('Cardera'))
  })
})

describe('morningLine', () => {
  it('dit ce qui reste', () => {
    expect(morningLine(2)).toMatch(/il en reste 2/)
    expect(morningLine(0)).toMatch(/Tout est fait/)
  })
})
