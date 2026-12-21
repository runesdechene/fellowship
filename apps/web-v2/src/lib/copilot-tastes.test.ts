/**
 * QUOI     — les tests des goûts écartés : trois « non » avant de demander, un « non » pour écarter.
 * POURQUOI — Lowe n'écarte jamais une catégorie sans l'avoir demandé (Uriel, 21/12/2026).
 */
import { describe, expect, it } from 'vitest'
import { tastes, type TasteAnswer } from './copilot-tastes'

const MEDIEVAL = { slug: 'fete-medievale', name: 'Médiéval' }
const GEEK = { slug: 'geek', name: 'Geek' }
const no = (id: string, tags: string[], at = '2026-12-10'): TasteAnswer => ({
  kind: 'suggestion',
  noteId: `suggestion:${id}`,
  answer: 'no',
  answeredAt: at,
  tags,
})
const asked = (answer: string, at: string): TasteAnswer => ({
  kind: 'taste',
  noteId: 'taste:fete-medievale',
  answer,
  answeredAt: at,
  tags: [],
})

describe('tastes', () => {
  it('demande après trois « non », quelle que soit l’écriture de la catégorie', () => {
    const answers = [
      no('a', ['Médiéval']),
      no('b', ['fete-medievale']),
      no('c', ['Médiéval', 'Geek']),
    ]
    expect(tastes([MEDIEVAL, GEEK], answers, [])).toEqual({ avoids: [], ask: [MEDIEVAL] })
    expect(tastes([MEDIEVAL], answers.slice(0, 2), []).ask).toEqual([])
  })

  it('ne demande pas une catégorie où le compte est inscrit', () => {
    const answers = [no('a', ['Médiéval']), no('b', ['Médiéval']), no('c', ['Médiéval'])]
    expect(tastes([MEDIEVAL], answers, ['fete-medievale']).ask).toEqual([])
  })

  it('écarte sur un « non » à la question ; un « oui » remet le compte à zéro', () => {
    const three = [no('a', ['Médiéval']), no('b', ['Médiéval']), no('c', ['Médiéval'])]
    expect(tastes([MEDIEVAL], [...three, asked('no', '2026-12-11')], [])).toEqual({
      avoids: ['fete-medievale', 'Médiéval'],
      ask: [],
    })
    expect(tastes([MEDIEVAL], [...three, asked('yes', '2026-12-11')], []).ask).toEqual([])
  })
})
