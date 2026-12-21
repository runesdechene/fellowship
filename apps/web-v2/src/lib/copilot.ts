/**
 * QUOI     — les notes du copilote : ce que les dates, les dossiers et les amis demandent
 *            aujourd'hui, une tâche par note, la plus pressée d'abord ; puis les nouvelles du
 *            réseau qui te concernent (un festival ajouté qui te ressemble, un compte à connaître).
 * POURQUOI — Uriel, 20/12/2026 : une chose à la fois. Tout se déduit des données de l'exposant :
 *            aucune conversation, rien d'inventé. Sans React, pour être testé seul.
 * ATTENTION — une place sans montant saisi ne fait pas de note : on ne sait pas s'il reste à payer.
 */
import { followReason, type FollowReason } from './community'
import { daysUntil, formatDateRange, formatDayMonth, parseSqlDate } from './dates'
import { balanceOf, type DossierInput } from './dossiers'
import type { Friend, GoingFriend } from './friends'
import { formatEuros } from './money'
import { reasonText, type Suggestion } from './suggestions'
import type { Category } from './copilot-tastes'

/** Ce qu'une note montre d'un festival : son affiche, et sa fiche au besoin. */
export interface NoteEvent {
  id: string
  name: string
  imageUrl: string | null
  tags: string[] | null
}

/** Ce que fait le bouton principal. */
export type NoteKind =
  'payment' | 'apply' | 'friend' | 'report' | 'road' | 'suggestion' | 'meet' | 'taste'

export interface Note {
  /** Stable d'une visite à l'autre : c'est lui qu'on retient après « Plus tard ». */
  id: string
  kind: NoteKind
  event: NoteEvent | null
  faces: Friend[]
  title: string
  text: string
  yes: string
  no: string
}

export interface CopilotSources {
  dossiers: (NoteEvent & { input: DossierInput })[]
  /** Les festivals repérés, candidatures encore ouvertes. */
  marked: (NoteEvent & { deadline: string })[]
  requests: Friend[]
  pendingReport: NoteEvent | null
  /** Mes prochaines dates, de la plus proche à la plus lointaine. */
  dates: { event: NoteEvent; confirmed: boolean; daysAway: number; friends: GoingFriend[] }[]
  suggestions: (Suggestion & { friends: Friend[] })[]
  /** Les festivals ajoutés depuis peu, dans les catégories de mes dates. */
  fresh: (NoteEvent & { startDate: string; endDate: string; refused?: boolean })[]
  /** Les comptes que je connais peut-être (accounts_to_follow). */
  toFollow: (Friend & { reason: FollowReason })[]
  /** Les catégories refusées trois fois : Lowe demande avant de les écarter (le profil du matin). */
  tastes: Category[]
}

/** La route se prépare dans les trois mois, pas avant. */
const ROAD_DAYS = 90

/** « avant le 10 janvier », « avant le 1er avril ». */
function before(sqlDate: string): string {
  return `avant le ${formatDayMonth(parseSqlDate(sqlDate)).replace(/^1 /, '1er ')}`
}

function paymentNote({ input, ...event }: CopilotSources['dossiers'][number]): Note[] {
  const acquired = input.status === 'inscrit' || input.status === 'confirme'
  if (!acquired || input.orientation === 'paye' || input.amount === null) return []
  const balance = balanceOf(input.amount, input.depositAmount ?? null, input.paymentStatus)
  if (!balance || balance.rest <= 0) return []
  // Un acompte versé sans son montant : on sait qu'il reste un solde, pas combien.
  const unknownRest = input.paymentStatus === 'acompte_verse' && !input.depositAmount
  // Insécable : le montant ne se coupe pas de son « € » dans un grand titre.
  const rest = formatEuros(balance.rest).replaceAll(' ', '\u00a0')
  return [
    {
      id: `payment:${event.id}`,
      kind: 'payment',
      event,
      faces: [],
      title: unknownRest
        ? 'Régler le solde'
        : balance.paid > 0
          ? `Régler les ${rest} qui restent`
          : `Régler ta place, ${rest}`,
      text: input.balanceDueOn ? `${event.name}, ${before(input.balanceDueOn)}` : event.name,
      yes: 'C’est réglé',
      no: 'Plus tard',
    },
  ]
}

export function buildNotes(sources: CopilotSources, me: Friend, today: Date): Note[] {
  const byDue = [...sources.dossiers].sort((a, b) =>
    (a.input.balanceDueOn ?? '9999').localeCompare(b.input.balanceDueOn ?? '9999'),
  )
  const payments = byDue.flatMap(paymentNote)

  const applications = sources.marked
    .filter(({ deadline }) => daysUntil(parseSqlDate(deadline), today) >= 0)
    .sort((a, b) => a.deadline.localeCompare(b.deadline))
    .map<Note>(({ deadline, ...event }) => ({
      id: `apply:${event.id}`,
      kind: 'apply',
      event,
      faces: [],
      title: 'Envoyer ton dossier',
      text: `${event.name}, ${before(deadline)}`,
      yes: 'Candidater',
      no: 'Plus tard',
    }))

  const requests = sources.requests.map<Note>((friend) => ({
    id: `friend:${friend.id}`,
    kind: 'friend',
    event: null,
    faces: [friend],
    title: 'Devenir amis ?',
    text: `${friend.name} te suit déjà`,
    yes: 'Suivre en retour',
    no: 'Plus tard',
  }))

  const report = sources.pendingReport
  const reports: Note[] = report
    ? [
        {
          id: `report:${report.id}`,
          kind: 'report',
          event: report,
          faces: [],
          title: 'Comment ça s’est passé ?',
          text: `${report.name} attend son bilan`,
          yes: 'Remplir mon bilan',
          no: 'Plus tard',
        },
      ]
    : []

  // Une seule question par festival : un ami, la route à deux ; plusieurs, un groupe avec tous.
  // « Pas intéressé » tait le festival entier (Uriel, 21/12/2026 : pas vingt fois la même question).
  // Le copilote n'en montre qu'une à la fois, celle de la date la plus proche (useCopilot).
  const road = sources.dates.flatMap<Note>(({ event, confirmed, daysAway, friends }) => {
    if (!confirmed || daysAway < 0 || daysAway > ROAD_DAYS) return []
    const going = friends.filter((friend) => !friend.applied)
    const [first, second] = going
    if (!first) return []
    const base = { id: `road:${event.id}`, kind: 'road' as const, event, no: 'Pas intéressé' }
    if (!second)
      return [
        {
          ...base,
          faces: [me, first],
          title: 'Faire la route ensemble ?',
          text: `${first.name} va aussi à ${event.name}`,
          yes: 'Lui écrire',
        },
      ]
    return [
      {
        ...base,
        faces: [me, ...going],
        title: 'Y aller en groupe ?',
        text: `${groupNames(going.map((friend) => friend.name))} vont aussi à ${event.name}`,
        yes: 'Créer le groupe',
      },
    ]
  })

  const suggestions = sources.suggestions.map<Note>((item) => ({
    id: `suggestion:${item.eventId}`,
    kind: 'suggestion',
    event: { id: item.eventId, name: item.name, imageUrl: item.imageUrl, tags: item.tags },
    faces: item.friends.slice(0, 3),
    title: item.reason.kind === 'friends' ? 'Y aller ensemble ?' : 'Et celui-là ?',
    text: `${item.name}, ${formatDateRange(parseSqlDate(item.startDate), parseSqlDate(item.endDate), 'long')}. ${reasonText(item.reason)}`,
    yes: 'Ça m’intéresse',
    no: 'Pas pour moi',
  }))

  // Un festival déjà proposé pour une autre raison ne revient pas comme nouveau.
  const proposed = new Set(suggestions.map((note) => note.event?.id))
  const fresh = sources.fresh
    .filter((item) => !proposed.has(item.id))
    .map<Note>(({ startDate, endDate, refused, ...item }) => ({
      id: `suggestion:${item.id}`,
      kind: 'suggestion',
      event: item,
      faces: [],
      // Un festival écarté puis repris n'est plus « nouveau » : il redevient une idée.
      title: refused ? 'Et celui-là ?' : 'Nouveau sur Fellowship',
      text: `${item.name}, ${formatDateRange(parseSqlDate(startDate), parseSqlDate(endDate), 'long')}. Il ressemble à tes festivals.`,
      yes: 'Ça m’intéresse',
      no: 'Pas pour moi',
    }))

  const tastes = sources.tastes.map<Note>((category) => ({
    id: `taste:${category.slug}`,
    kind: 'taste',
    // L'affiche de la catégorie, comme sur une fiche sans image.
    event: {
      id: `taste:${category.slug}`,
      name: category.name,
      imageUrl: null,
      tags: [category.slug],
    },
    faces: [],
    title: `${category.name}, ça t’intéresse toujours ?`,
    text: 'Tu as dit non à trois festivals de ce genre. Je continue à t’en proposer ?',
    yes: 'Oui, toujours',
    no: 'Plus maintenant',
  }))

  const meet = sources.toFollow.map<Note>(({ reason, ...account }) => ({
    id: `meet:${account.id}`,
    kind: 'meet',
    event: null,
    faces: [account],
    title: 'Tu connais peut-être ?',
    text: `${account.name}, ${followReason(reason)}`,
    yes: 'Suivre',
    no: 'Pas pour moi',
  }))

  return [
    ...payments,
    ...applications,
    ...requests,
    ...reports,
    ...road,
    // La question passe avant les idées : sa réponse change celles qui suivent.
    ...tastes,
    ...suggestions,
    ...fresh,
    ...meet,
  ]
}

/** « Yggdrasil : pas intéressé. » : la gélule dit sur quoi porte la réponse (maquette du 21/12/2026). */
export function aboutNote(note: Note, text: string): string {
  const subject = note.event?.name ?? note.faces.at(-1)?.name
  return subject ? `${subject}\u00a0: ${text.charAt(0).toLowerCase()}${text.slice(1)}` : text
}

/** « Lina et Tom », « Lina, Tom et Zoé », « Lina, Tom et 3 autres ». */
function groupNames(names: string[]): string {
  if (names.length <= 3) return names.slice(0, -1).join(', ') + ' et ' + names.slice(-1).join('')
  return `${names.slice(0, 2).join(', ')} et ${String(names.length - 2)} autres`
}
