/**
 * QUOI     — les tests du profil de Lowe : lu seulement s'il est récent, et appliqué aux seules idées.
 * POURQUOI — un profil périmé ou mal formé ne doit jamais cacher une tâche ni vider la pile.
 */
import { describe, expect, it } from 'vitest'
import type { Note } from './copilot'
import { readProfile, withProfile } from './copilot-profile'

const NOW = new Date('2026-12-21T09:00:00Z')
const note = (id: string, kind: Note['kind'], tags: string[] = []): Note => ({
  id,
  kind,
  event: { id, name: id, imageUrl: null, tags },
  faces: [],
  title: id,
  text: id,
  yes: 'Oui',
  no: 'Non',
})

describe('readProfile', () => {
  it('ne lit qu’un profil de la semaine, en gardant les seuls mots', () => {
    expect(
      readProfile(
        { likes: ['geek', 3], avoids: 'x', ask: [{ slug: 'geek', name: 'Geek' }, { slug: 1 }] },
        '2026-12-20T05:00:00Z',
        NOW,
      ),
    ).toEqual({ likes: ['geek'], avoids: [], ask: [{ slug: 'geek', name: 'Geek' }] })
    expect(readProfile({ likes: ['geek'] }, '2026-12-01T05:00:00Z', NOW)).toBeNull()
    expect(readProfile(null, '2026-12-20T05:00:00Z', NOW)).toBeNull()
  })
})

describe('withProfile', () => {
  it('écarte et trie les idées, sans toucher aux tâches', () => {
    const notes = [
      note('payer', 'payment', ['fete-medievale']),
      note('médiéval', 'suggestion', ['fete-medievale']),
      note('marché', 'suggestion', ['marche']),
      note('geek', 'suggestion', ['geek']),
      note('lina', 'meet'),
    ]
    const sorted = withProfile(notes, { likes: ['geek'], avoids: ['fete-medievale'], ask: [] })
    expect(sorted.map((item) => item.id)).toEqual(['payer', 'geek', 'marché', 'lina'])
    expect(withProfile(notes, null)).toBe(notes)
  })
})
