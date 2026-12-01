/**
 * QUOI     — les tests de nearestSnap (lib/useDragScroll.ts) : où se pose une rangée lâchée.
 * POURQUOI — viser à côté d'une carte ferait encore sauter la rangée à l'arrivée.
 */
import { describe, expect, it } from 'vitest'
import { nearestSnap } from './useDragScroll'

describe('nearestSnap', () => {
  const cards = [0, 311, 622, 933]

  it('se pose sur la carte la plus proche', () => {
    expect(nearestSnap(cards, 140, 2000)).toBe(0)
    expect(nearestSnap(cards, 180, 2000)).toBe(311)
  })

  it('ne dépasse jamais le bout de la rangée', () => {
    expect(nearestSnap(cards, 690, 700)).toBe(700)
  })
})
