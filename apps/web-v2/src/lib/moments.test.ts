/**
 * QUOI     — les tests de lib/moments.ts : le regroupement par festival et la phrase.
 * POURQUOI — une carte qui oublie quelqu'un, ou qui accorde mal, se voit en grand.
 */
import { describe, expect, it } from 'vitest'
import type { FeedKind, FeedLine } from './community'
import { actorNames, festivalActs, toMoments, withArrivals } from './moments'

function line(id: string, kind: FeedKind, who: string, day: number): FeedLine {
  return {
    id,
    kind,
    at: new Date(2026, 10, day),
    who: { id: who, name: who, avatarUrl: null, slug: null },
    target: null,
    event: {
      id: 'fete',
      name: 'la Fête',
      city: null,
      department: null,
      startDate: '2027-06-12',
      endDate: '2027-06-14',
      imageUrl: null,
      tags: [],
    },
    stars: null,
    comment: null,
    detail: null,
    companions: [],
  }
}

describe('toMoments', () => {
  it('réunit ceux qui vont au même festival, la plus récente en tête, sans les abonnements', () => {
    const moments = toMoments([
      line('1', 'going', 'Forge', 1),
      line('2', 'follow', 'Ours', 4),
      line('3', 'review', 'Verre', 2),
      line('4', 'going', 'Louve', 3),
    ])
    expect(moments.map((m) => m.line.id)).toEqual(['4', '3'])
    expect(moments[0]?.lines.map((l) => l.who?.name)).toEqual(['Louve', 'Forge'])
  })

  it('réunit sur une carte tout ce qui touche un même festival', () => {
    const moments = toMoments([line('1', 'added', 'Pince', 1), line('2', 'interested', 'Pooka', 3)])
    expect(moments).toHaveLength(1)
  })
})

describe('festivalActs', () => {
  const now = new Date(2026, 10, 20)
  const say = (...lines: ReturnType<typeof line>[]) =>
    toMoments(lines)
      .flatMap((moment) => festivalActs(moment, now))
      .map((a) => `${actorNames(a.people)} ${a.verbs}${a.isNew ? ' *' : ''}`)

  it('une ligne par personne, la plus récente d’abord, neuve pendant une semaine', () => {
    expect(
      say(
        line('1', 'added', 'Pince', 2),
        line('2', 'interested', 'Pince', 2),
        line('3', 'going', 'Pooka', 19),
      ),
    ).toEqual(['Pooka y va *', 'Pince l’a ajouté, s’y intéresse'])
  })

  it('accorde ceux qui ont fait la même chose', () => {
    const people = ['A', 'B', 'C'].map((name, i) => line(name, 'going', name, 19 - i))
    expect(say(...people)).toEqual(['A et 2 autres y vont *'])
  })

  it('ne mêle pas le neuf et l’ancien sur une ligne', () => {
    expect(say(line('1', 'going', 'A', 19), line('2', 'going', 'B', 2))).toEqual([
      'A y va *',
      'B y va',
    ])
  })
})

describe('withArrivals', () => {
  it('ajoute deux arrivées au plus, et rien d’autre de la plateforme', () => {
    const platform = [1, 2, 3].map((n) => line(`a${String(n)}`, 'arrival', 'N', n))
    const lines = withArrivals([], [...platform, line('x', 'going', 'Y', 5)])
    expect(lines.map((l) => l.id)).toEqual(['a1', 'a2'])
  })
})
