/**
 * QUOI     — les « moments » du tableau de bord : les lignes du fil de la communauté rangées en
 *            cartes, et ce que chacun a fait sur un même festival.
 * POURQUOI — Uriel, 01/12/2026 : le tableau de bord montre le réseau en grandes cartes. Un
 *            festival n'a qu'une carte (ajouté, on y va, candidaté, on s'y intéresse). Les avis
 *            gardent la leur. Logique pure, testée seule.
 */
import type { FeedKind, FeedLine, FeedPerson } from './community'

/** « X suit Y » et les visites font de pauvres cartes : ils restent dans Ma communauté. */
const SHOWN: readonly FeedKind[] = ['arrival', 'going', 'applied', 'interested', 'added', 'review']
/** Les gestes réunis sur la carte d'un festival, dans l'ordre où la carte les dit. */
const TOGETHER = ['added', 'going', 'applied', 'interested'] as const
export type Gesture = (typeof TOGETHER)[number]

/** Les arrivées mêlées aux nouvelles de ses abonnements : au-delà, elles prendraient la place. */
const MAX_ARRIVALS = 2

export interface Moment {
  /** La ligne la plus récente du moment. */
  line: FeedLine
  /** Toutes ses lignes, la plus récente en tête : plusieurs pour un festival. */
  lines: FeedLine[]
}

function isGesture(kind: FeedKind): kind is Gesture {
  return TOGETHER.some((gesture) => gesture === kind)
}

export function toMoments(lines: FeedLine[]): Moment[] {
  const moments = new Map<string, Moment>()
  const recent = lines.filter((line) => SHOWN.includes(line.kind))
  for (const line of recent.sort((a, b) => b.at.getTime() - a.at.getTime())) {
    const key = isGesture(line.kind) ? `festival/${line.event?.id ?? ''}` : line.id
    const moment = moments.get(key)
    if (moment) moment.lines.push(line)
    else moments.set(key, { line, lines: [line] })
  }
  return [...moments.values()]
}

/** Aux nouvelles de ses abonnements, les dernières arrivées sur Fellowship (que ce fil n'a pas). */
export function withArrivals(network: FeedLine[], platform: FeedLine[]): FeedLine[] {
  const arrivals = platform.filter((line) => line.kind === 'arrival').slice(0, MAX_ARRIVALS)
  return [...network, ...arrivals]
}

/** Ce que la carte dit après les noms : au singulier, au pluriel. */
const VERBS: Record<Gesture, [string, string]> = {
  added: ['l’a ajouté', 'l’ont ajouté'],
  going: ['y va', 'y vont'],
  applied: ['y a candidaté', 'y ont candidaté'],
  interested: ['s’y intéresse', 's’y intéressent'],
}

/** Un geste de moins d'une semaine se signale comme neuf (Uriel, 01/12/2026). */
const NEW_FOR_MS = 7 * 24 * 60 * 60 * 1000

export interface Act {
  /** Ceux qui ont fait la même chose ; vide : un créateur que la base ne connaît pas. */
  people: FeedPerson[]
  /** Le premier des gestes, pour l'icône. */
  gesture: Gesture
  /** « l’a ajouté, s’y intéresse » */
  verbs: string
  isNew: boolean
}

/** Les gestes d'un lot de lignes, dans l'ordre où la carte les dit. */
function gesturesOf(lines: FeedLine[]): Gesture[] {
  return TOGETHER.filter((gesture) => lines.some((line) => line.kind === gesture))
}

function groupBy<T>(items: T[], keyOf: (item: T) => string): T[][] {
  const groups = new Map<string, T[]>()
  for (const item of items) {
    const group = groups.get(keyOf(item))
    if (group) group.push(item)
    else groups.set(keyOf(item), [item])
  }
  return [...groups.values()]
}

/**
 * Les lignes de la carte d'un festival, la plus récente d'abord. Les gestes d'une personne tiennent
 * sur une ligne, et ceux qui ont fait la même chose la partagent ; le neuf ne se mêle jamais à
 * l'ancien, sinon « New » désignerait les deux.
 */
export function festivalActs({ lines }: Moment, now: Date): Act[] {
  const isNew = (line: FeedLine) => now.getTime() - line.at.getTime() < NEW_FOR_MS
  const perPerson = groupBy(lines, (line) => `${line.who?.id ?? ''}/${String(isNew(line))}`)
  const describe = (own: FeedLine[]) =>
    `${gesturesOf(own).join()}/${String(own.some((line) => isNew(line)))}`
  return groupBy(perPerson, describe).map((group) => {
    const [first = []] = group
    const gestures = gesturesOf(first)
    const many = group.length > 1 ? 1 : 0
    return {
      people: group.flatMap((own) => own[0]?.who ?? []),
      gesture: gestures[0] ?? 'going',
      verbs: gestures.map((gesture) => VERBS[gesture][many]).join(', '),
      isNew: first.some((line) => isNew(line)),
    }
  })
}

/** « Quelqu’un », « A », « A et B », « A et 2 autres ». */
export function actorNames(people: FeedPerson[]): string {
  const [first, second] = people.map((person) => person.name)
  if (people.length <= 1) return first ?? 'Quelqu’un'
  if (people.length === 2) return `${first ?? ''} et ${second ?? ''}`
  return `${first ?? ''} et ${String(people.length - 1)} autres`
}
