/**
 * QUOI     — les tests du copilote : quelles notes, dans quel ordre, et ce que retient « Plus tard ».
 * POURQUOI — une note de trop réclame un argent déjà versé ; une note oubliée fait rater une date.
 */
import { describe, expect, it } from 'vitest'
import { buildNotes, type CopilotSources } from './copilot'
import { choiceLine, recentChoices, setAside, silenced, taken } from './copilot-memory'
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

describe('taken', () => {
  it('tait une route acceptée pour de bon, et seulement elle', () => {
    const at = '2026-12-22T11:24:00Z'
    const answers = [
      { noteId: 'road:clermont', answer: 'yes', until: null, answeredAt: at },
      { noteId: 'road:yggdrasil', answer: 'later', until: '2026-12-28T00:00:00Z', answeredAt: at },
      { noteId: 'report:bilan', answer: 'yes', until: null, answeredAt: at },
    ]
    expect([...taken(answers)]).toEqual(['road:clermont'])
  })
})

describe('recentChoices', () => {
  it('rend les refus et mises de côté du mois qui taisent encore leur note, le plus récent d’abord', () => {
    const notes = [
      { id: 'ancien' },
      { id: 'non' },
      { id: 'plus-tard' },
      { id: 'oui' },
      { id: 'repris' },
    ]
    const answers = [
      { noteId: 'ancien', answer: 'no', until: null, answeredAt: '2026-10-01T00:00:00Z' },
      { noteId: 'non', answer: 'no', until: null, answeredAt: '2026-12-20T09:00:00Z' },
      {
        noteId: 'plus-tard',
        answer: 'later',
        until: '2026-12-27T00:00:00Z',
        answeredAt: '2026-12-20T10:00:00+00:00',
      },
      { noteId: 'oui', answer: 'yes', until: null, answeredAt: '2026-12-20T11:00:00Z' },
      // Une réponse dont Lowe ne sait plus refaire la note ne se montre pas.
      { noteId: 'disparu', answer: 'no', until: null, answeredAt: '2026-12-20T12:00:00Z' },
    ]
    expect(recentChoices(notes, answers, TODAY).map(({ note }) => note.id)).toEqual([
      'plus-tard',
      'non',
    ])
  })
})

describe('choiceLine', () => {
  const now = new Date(2026, 11, 21, 15)
  const answer = (answeredAt: Date, kind = 'no', until: string | null = null) => ({
    noteId: 'n',
    answer: kind,
    until,
    answeredAt: answeredAt.toISOString(),
  })
  it('dit l’heure aujourd’hui, le jour cette semaine, la date au-delà', () => {
    expect(choiceLine('Pas intéressé', answer(new Date(2026, 11, 21, 12, 24)), now)).toEqual({
      group: 'Aujourd’hui',
      line: 'Pas intéressé, à 12:24',
    })
    expect(choiceLine('Pas pour moi', answer(new Date(2026, 11, 17, 9)), now)).toEqual({
      group: 'Cette semaine',
      line: 'Pas pour moi, jeudi',
    })
    expect(choiceLine('Pas pour moi', answer(new Date(2026, 11, 2, 9)), now).line).toBe(
      'Pas pour moi, le 2 décembre',
    )
  })
  it('dit jusqu’à quand une note est mise de côté', () => {
    const later = answer(new Date(2026, 11, 21, 12), 'later', new Date(2026, 11, 28).toISOString())
    expect(choiceLine('Plus tard', later, now).line).toBe(
      'Mise de côté jusqu’au 28 décembre, à 12:00',
    )
  })
})
