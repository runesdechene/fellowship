/**
 * QUOI     — les tests du copilote : quelles notes, dans quel ordre, et ce que retient « Plus tard ».
 * POURQUOI — une note de trop réclame un argent déjà versé ; une note oubliée fait rater une date.
 */
import { describe, expect, it } from 'vitest'
import { buildNotes, type CopilotSources } from './copilot'
import { setAside, silenced } from './copilot-memory'
import type { DossierInput } from './dossiers'

const TODAY = new Date(2026, 11, 20)
const me = { id: 'moi', name: 'Moi', avatarUrl: null }
const lina = { id: 'lina', name: 'Lina', avatarUrl: null }
const event = (id: string) => ({ id, name: id, imageUrl: null, tags: null })
const EMPTY: CopilotSources = {
  dossiers: [],
  marked: [],
  requests: [],
  pendingReport: null,
  dates: [],
  suggestions: [],
  fresh: [],
  toFollow: [],
  tastes: [],
}
const build = (sources: Partial<CopilotSources>) => buildNotes({ ...EMPTY, ...sources }, me, TODAY)
const pay = (id: string, input: Partial<DossierInput>) => ({
  ...event(id),
  input: {
    status: 'inscrit',
    paymentStatus: 'a_payer',
    orientation: 'payeur',
    amount: 180,
    ...input,
  },
})

describe('buildNotes', () => {
  it('ne dit rien quand il n’y a rien à faire', () => {
    expect(build({})).toEqual([])
  })

  it('réclame ce qui reste, et seulement ce qui est dû', () => {
    const notes = build({
      dossiers: [
        pay('place', {}),
        pay('solde', {
          paymentStatus: 'acompte_verse',
          depositAmount: 60,
          balanceDueOn: '2027-01-10',
        }),
        pay('inconnu', { paymentStatus: 'acompte_verse' }),
        pay('payé', { paymentStatus: 'paye' }),
        pay('cachet', { orientation: 'paye' }),
        pay('en attente', { status: 'en_cours' }),
        pay('sans montant', { amount: null }),
      ],
    })
    expect(notes.map((note) => note.id)).toEqual([
      'payment:solde',
      'payment:place',
      'payment:inconnu',
    ])
    expect(notes[0]?.title).toMatch(/120.€ qui restent/)
    expect(notes[0]?.text).toBe('solde, avant le 10 janvier')
    expect(notes[2]?.title).toBe('Régler le solde')
  })

  it('garde les candidatures ouvertes, la plus pressée d’abord', () => {
    const notes = build({
      marked: [
        { ...event('tard'), deadline: '2027-04-01' },
        { ...event('close'), deadline: '2026-12-19' },
        { ...event('ce soir'), deadline: '2026-12-20' },
      ],
    })
    expect(notes.map((note) => note.id)).toEqual(['apply:ce soir', 'apply:tard'])
    expect(notes[1]?.text).toBe('tard, avant le 1er avril')
  })

  it('propose la route avec un ami pas encore inscrit, dans les trois mois', () => {
    const date = (id: string, daysAway: number, applied = false) => ({
      event: event(id),
      confirmed: true,
      daysAway,
      friends: [{ ...lina, applied }],
    })
    const dates = [date('incertain', 10, true), date('a', 40), date('b', 50), date('loin', 120)]
    expect(build({ dates }).map((note) => note.id)).toEqual(['road:a', 'road:b'])
  })

  it('propose un seul groupe quand plusieurs amis vont au même festival', () => {
    const friend = (name: string) => ({ id: name, name, avatarUrl: null, applied: false })
    const dates = [
      {
        event: event('Fest'),
        confirmed: true,
        daysAway: 30,
        friends: ['Lina', 'Tom', 'Zoé', 'Max'].map(friend),
      },
    ]
    const notes = build({ dates })
    expect(notes.map((note) => note.id)).toEqual(['road:Fest'])
    expect(notes[0]?.text).toBe('Lina, Tom et 2 autres vont aussi à Fest')
    expect(notes[0]?.yes).toBe('Créer le groupe')
  })

  it('fait passer l’argent et les dates limites avant les idées', () => {
    const notes = build({
      suggestions: [
        {
          eventId: 'idée',
          name: 'Idée',
          city: null,
          startDate: '2027-07-24',
          endDate: '2027-07-25',
          imageUrl: null,
          tags: [],
          reason: { kind: 'friends', friendName: 'Lina', others: 0 },
          friends: [lina],
        },
      ],
      requests: [lina],
      pendingReport: event('passé'),
      marked: [{ ...event('repéré'), deadline: '2027-01-05' }],
      dossiers: [pay('place', {})],
    })
    expect(notes.map((note) => note.kind)).toEqual([
      'payment',
      'apply',
      'friend',
      'report',
      'suggestion',
    ])
  })
})

describe('les nouvelles du réseau', () => {
  const dates = { startDate: '2027-05-01', endDate: '2027-05-02' }
  const suggestion = {
    eventId: 'proposé',
    name: 'proposé',
    city: null,
    ...dates,
    imageUrl: null,
    tags: [],
    reason: { kind: 'near' as const },
    friends: [],
  }

  it('passe après les idées, sans proposer deux fois le même festival', () => {
    const notes = build({
      suggestions: [suggestion],
      fresh: [
        { ...event('proposé'), ...dates },
        { ...event('neuf'), ...dates },
      ],
      toFollow: [{ ...lina, reason: { kind: 'nearby' } }],
    })
    expect(notes.map((note) => note.id)).toEqual([
      'suggestion:proposé',
      'suggestion:neuf',
      'meet:lina',
    ])
    expect(notes[2]?.text).toBe('Lina, nouveau sur Fellowship')
  })
})

describe('silenced', () => {
  it('tait un « non » pour toujours, un « plus tard » jusqu’à son jour, jamais un « oui »', () => {
    const answers = [
      { noteId: 'non', answer: 'no', until: null, answeredAt: '2026-12-01T00:00:00Z' },
      {
        noteId: 'non-échu',
        answer: 'no',
        until: '2026-12-01T00:00:00Z',
        answeredAt: '2026-12-01T00:00:00Z',
      },
      {
        noteId: 'plus-tard',
        answer: 'later',
        until: '2026-12-23T00:00:00Z',
        answeredAt: '2026-12-01T00:00:00Z',
      },
      {
        noteId: 'échu',
        answer: 'later',
        until: '2026-12-19T00:00:00Z',
        answeredAt: '2026-12-01T00:00:00Z',
      },
      { noteId: 'oui', answer: 'yes', until: null, answeredAt: '2026-12-01T00:00:00Z' },
    ]
    expect([...silenced(answers, TODAY)]).toEqual(['non', 'plus-tard'])
    // Seul le « plus tard » en cours reste à portée, sous la pile.
    expect([...setAside(answers, TODAY)]).toEqual(['plus-tard'])
  })
})
