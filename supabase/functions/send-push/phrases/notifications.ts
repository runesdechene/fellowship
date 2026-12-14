// COPIE de apps/web-v2/src/lib/notifications.ts — ne pas modifier : node apps/web-v2/scripts/sync-push-phrases.mjs
/**
 * QUOI     — les notifications en phrases : ce que dit chacune, où elle mène, et leur groupement
 *            par jour (Aujourd'hui, Cette semaine, Plus tôt).
 * POURQUOI — la base écrit les notifications (déclencheurs) avec leurs données brutes ; la cloche
 *            les rend lisibles. Logique pure, testée seule.
 * ATTENTION — les dates passent par lib/dates.ts. Un type que la V2 ne sait pas dire (ou une donnée manquante) rend null : il n'est
 *            pas affiché, comme dans la V1.
 */

import { formatDateSpan, formatDayMonth, monthName, parseSqlDate } from './dates.ts'
import { readReason, reasonInSentence } from './suggestions.ts'
import { eventPath } from './event-path.ts'

/** Les types que la cloche sait dire. La lecture ne demande QU'EUX : une limite de 50 lignes
 *  remplie de types illisibles viderait la cloche (piège vu en relecture, 09/10/2026). */
export const KNOWN_TYPES = [
  'new_edition',
  'thread_question',
  'thread_reply',
  'best_reply',
  'review_reply',
  'friend_going',
  'event_updated',
  'new_follower',
  'welcome',
  'deadline_reminder',
  'friend_added_event',
  'weekly_new_events',
  'daily_new_events',
  'suggestion',
  'app_update',
  'app_update_reply',
  'app_update_comment',
  'mention',
] as const

export interface NotificationRow {
  id: string
  /** Le destinataire : l'enseigne ou la personne pour qui la notification a été écrite. */
  actor_id: string
  type: string
  data: Record<string, unknown>
  read: boolean
  created_at: string
}

export type NotificationIcon =
  | 'question'
  | 'reply'
  | 'star'
  | 'friend'
  | 'follow'
  | 'update'
  | 'edition'
  | 'deadline'
  | 'explore'
  | 'suggestion'

/** Un morceau de phrase : du texte simple, ou des mots en gras. */
export type TextPart = string | { strong: string }

export interface NotificationView {
  id: string
  /** Pour qui elle a été écrite : un geste (« Repérer ») agit pour cet acteur-là. */
  ownerId: string
  read: boolean
  at: Date
  /** Le surtitre (« Nouvelle édition »). */
  eyebrow?: string
  /** Un geste dans la cloche, sans ouvrir la fiche. */
  action?: { kind: 'mark'; eventId: string }
  icon: NotificationIcon
  /** La phrase, ses mots en gras à part : un nom, un festival, « 7 jours ». */
  text: TextPart[]
  href: string
  /** Ce qui illustre la ligne à la place de l'icône : la personne qui agit, ou l'affiche de la
   *  date. `url` est relue au chargement (useNotifications) ; absente, l'icône reste. */
  picture: NotificationPicture | null
}

export interface NotificationPicture {
  kind: 'avatar' | 'poster'
  /** L'acteur (avatar) ou l'événement (affiche) dont on lit l'image. */
  id: string
  name: string
  url: string | null
}

/** Ce qu'une personne a fait : on montre son visage (Uriel, 19/10/2026). */
const BY_SOMEONE = new Set([
  'thread_question',
  'thread_reply',
  'review_reply',
  'friend_going',
  'new_follower',
  'welcome',
  'friend_added_event',
  'mention',
])

/** Ce qui arrive à une date : on montre son affiche. */
const ABOUT_A_DATE = new Set([
  'new_edition',
  'best_reply',
  'event_updated',
  'deadline_reminder',
  'suggestion',
])

/** L'image d'une notification ; les nouveaux festivals gardent leur icône. */
export function pictureOf(type: string, data: Record<string, unknown>): NotificationPicture | null {
  const who = text(data, 'actor_id')
  const eventId = text(data, 'event_id')
  if (BY_SOMEONE.has(type) && who) {
    const name = text(data, 'actor_name') ?? ''
    return { kind: 'avatar', id: who, name, url: text(data, 'actor_avatar_url') }
  }
  if (ABOUT_A_DATE.has(type) && eventId) {
    return { kind: 'poster', id: eventId, name: text(data, 'event_name') ?? '', url: null }
  }
  return null
}

function text(data: Record<string, unknown>, key: string): string | null {
  const value = data[key]
  return typeof value === 'string' && value !== '' ? value : null
}

export type Phrase = Pick<NotificationView, 'icon' | 'text' | 'href' | 'eyebrow' | 'action'>

/** Ce que dit une notification et où elle mène. La cloche l'affiche ; le téléphone la reçoit
 *  (lib/push-lines.ts). */
export function notificationPhrase(type: string, data: Record<string, unknown>): Phrase | null {
  const who = text(data, 'actor_name')
  const event = text(data, 'event_name')
  const eventId = text(data, 'event_id')
  const fiche = eventId ? eventPath(eventId) : null
  const discussion = fiche ? `${fiche}#discussions` : null

  switch (type) {
    case 'new_edition': {
      const start = text(data, 'start_date')
      const end = text(data, 'end_date')
      const year = data.previous_year
      if (!event || !eventId || !fiche || !start || !end) return null
      const dates = formatDateSpan(parseSqlDate(start), parseSqlDate(end))
      const startYear = start.slice(0, 4)
      const before = typeof year === 'number' ? ` Tu y étais en ${String(year)}.` : ''
      return {
        icon: 'edition',
        eyebrow: 'Nouvelle édition',
        text: [{ strong: event }, ` revient ${dates} ${startYear}.${before}`],
        href: fiche,
        action: { kind: 'mark', eventId },
      }
    }
    case 'thread_question': {
      const title = text(data, 'thread_title')
      if (!who || !event || !discussion) return null
      const quoted = title ? ` : « ${title} »` : ''
      return {
        icon: 'question',
        text: [{ strong: who }, ` pose une question sur ${event}${quoted}`],
        href: discussion,
      }
    }
    case 'mention': {
      // Taguer ouvre le sujet au tagué : le lien ouvre sa story, où qu'il soit.
      const conversation = text(data, 'conversation_id')
      const mot = text(data, 'mot')
      if (!who || !conversation) return null
      return {
        icon: 'reply',
        text: [{ strong: who }, ' t’a mentionné dans un sujet', mot ? ` : « ${mot} »` : '.'],
        href: `/?discussion=${conversation}`,
      }
    }
    case 'new_message': {
      // Que le téléphone : la cloche ne lit pas ce type, la boule rouge de Messages le dit déjà.
      const conversation = text(data, 'conversation_id')
      const title = text(data, 'title')
      if (!who || !conversation) return null
      return {
        icon: 'reply',
        text: [{ strong: who }, title ? ` a écrit dans « ${title} ».` : ' t’a écrit.'],
        href: `/messages/${conversation}`,
      }
    }
    case 'thread_reply':
      if (!who || !event || !discussion) return null
      return {
        icon: 'reply',
        text: [{ strong: who }, ` a répondu à ta question sur ${event}`],
        href: discussion,
      }
    case 'best_reply':
      if (!event || !discussion) return null
      return {
        icon: 'star',
        text: [{ strong: event }, ' : ta réponse a été choisie'],
        href: discussion,
      }
    case 'review_reply':
      if (!who || !event || !fiche) return null
      return {
        icon: 'reply',
        text: [{ strong: who }, ` a répondu à ton avis sur ${event}`],
        href: fiche,
      }
    case 'friend_going':
      if (!who || !event || !fiche) return null
      return {
        icon: 'friend',
        text: [{ strong: who }, ` s’est inscrit à ${event}, où tu vas aussi.`],
        href: fiche,
      }
    case 'event_updated':
      if (!event || !fiche) return null
      return { icon: 'update', text: [{ strong: event }, ' a été mis à jour.'], href: fiche }
    case 'new_follower':
      if (!who) return null
      return {
        icon: 'follow',
        text: [{ strong: who }, ' suit maintenant ta vitrine.'],
        href: '/communaute/abonnes',
      }
    case 'welcome':
      if (!who) return null
      return {
        icon: 'follow',
        text: [{ strong: who }, ' te souhaite la bienvenue sur Fellowship.'],
        href: '/communaute/abonnes',
      }
    case 'deadline_reminder': {
      const deadline = text(data, 'deadline')
      const days = data.days_left
      if (!event || !fiche || !deadline || typeof days !== 'number') return null
      if (days <= 0) {
        return {
          icon: 'deadline',
          text: [{ strong: 'Dernier jour' }, ' pour candidater à ', { strong: event }, '.'],
          href: fiche,
        }
      }
      const left = `${String(days)} ${days === 1 ? 'jour' : 'jours'}`
      const close = formatDayMonth(parseSqlDate(deadline))
      return {
        icon: 'deadline',
        text: [
          'Plus que ',
          { strong: left },
          ' pour candidater à ',
          { strong: event },
          ` — clôture le ${close}.`,
        ],
        href: fiche,
      }
    }
    case 'friend_added_event': {
      const start = text(data, 'start_date')
      const end = text(data, 'end_date')
      const city = text(data, 'city')
      if (!who || !event || !fiche || !start || !end) return null
      const dates = `${formatDateSpan(parseSqlDate(start), parseSqlDate(end))} ${start.slice(0, 4)}`
      const where = city ? `, à ${city} ${dates}.` : `, ${dates}.`
      return {
        icon: 'friend',
        text: [{ strong: who }, ' a ajouté ', { strong: event }, where],
        href: fiche,
      }
    }
    case 'weekly_new_events': {
      const count = data.count
      if (typeof count !== 'number' || count < 1) return null
      const added = count === 1 ? '1 nouvel événement' : `${String(count)} nouveaux événements`
      return {
        icon: 'explore',
        text: [{ strong: added }, ' sur Fellowship cette semaine.'],
        href: '/festivals',
      }
    }
    case 'daily_new_events': {
      const count = data.count
      const [first, second] = Array.isArray(data.names) ? (data.names as unknown[]) : []
      if (typeof count !== 'number') return null
      // En gratuit : les festivals au-delà des 6 mois, comptés sans être nommés.
      const later = typeof data.later === 'number' ? data.later : 0
      const after = text(data, 'after')
      const waiting = later === 1 ? 't’attend' : 't’attendent'
      const month = after ? monthName(parseSqlDate(after)) : null
      if (count === 0) {
        if (later === 0 || !month) return null
        const added = later === 1 ? '1 nouveau festival' : `${String(later)} nouveaux festivals`
        return {
          icon: 'explore',
          text: [
            { strong: added },
            ` ${waiting} après ${month}. Passe en `,
            { strong: 'formule Éclaireur' },
            ` pour ${later === 1 ? 'le' : 'les'} voir.`,
          ],
          href: '/pro',
        }
      }
      const more = later === 1 ? '1 autre festival' : `${String(later)} autres festivals`
      const teaser = later > 0 && month ? ` ${more} ${waiting} après ${month}.` : ''
      if (typeof first !== 'string') return null
      if (count === 1) {
        if (!fiche) return null
        return {
          icon: 'explore',
          text: [{ strong: first }, ` vient d’arriver sur Fellowship.${teaser}`],
          href: fiche,
        }
      }
      if (typeof second !== 'string') return null
      const others = count - 2
      const rest = others === 1 ? '1 autre festival' : `${String(others)} autres festivals`
      return {
        icon: 'explore',
        text: [
          { strong: first },
          others > 0 ? ', ' : ' et ',
          { strong: second },
          `${others > 0 ? ` et ${rest}` : ''} viennent d’arriver sur Fellowship.${teaser}`,
        ],
        href: '/festivals',
      }
    }
    case 'app_update': {
      const title = text(data, 'title')
      if (!title) return null
      return { icon: 'update', text: ['Nouveauté : ', { strong: title }], href: '/nouveautes' }
    }
    case 'app_update_reply': {
      const title = text(data, 'title')
      if (!who || !title) return null
      return {
        icon: 'reply',
        text: [{ strong: who }, ` a répondu à ton commentaire sur « ${title} »`],
        href: '/nouveautes',
      }
    }
    case 'app_update_comment': {
      const title = text(data, 'title')
      if (!who || !title) return null
      return {
        icon: 'reply',
        text: [{ strong: who }, ` a commenté « ${title} »`],
        href: '/nouveautes',
      }
    }
    case 'suggestion': {
      const start = text(data, 'start_date')
      const end = text(data, 'end_date')
      const city = text(data, 'city')
      const reason = readReason(data.reason)
      if (!event || !fiche || !start || !end || !reason) return null
      const dates = formatDateSpan(parseSqlDate(start), parseSqlDate(end))
      const where = city ? ` à ${city} ${dates}` : ` ${dates}`
      return {
        icon: 'suggestion',
        text: [{ strong: event }, `${where} pourrait t’intéresser : ${reasonInSentence(reason)}.`],
        href: fiche,
      }
    }
    default:
      return null
  }
}

/** Le paramètre qui dit pour quelle casquette une page s'ouvre ; AppShell l'active puis l'efface. */
export const ACCOUNT_PARAM = 'compte'

/** Le lien d'une notification, ouvert au nom de son destinataire : sans lui, la fiche montrerait
 *  le dossier de l'enseigne active, pas celui de l'enseigne prévenue (Uriel, 22/10/2026). */
export function withAccount(href: string, actorId: string): string {
  const url = new URL(href, 'https://flw.sh')
  url.searchParams.set(ACCOUNT_PARAM, actorId)
  return url.pathname + url.search + url.hash
}

export function notificationView(row: NotificationRow): NotificationView | null {
  const said = notificationPhrase(row.type, row.data)
  if (!said) return null
  return {
    id: row.id,
    ownerId: row.actor_id,
    read: row.read,
    at: new Date(row.created_at),
    ...said,
    picture: pictureOf(row.type, row.data),
  }
}

/** Ce que la cloche compte : ce qui est arrivé depuis sa dernière ouverture (Uriel, 22/10/2026). */
export function unseenCount(dates: Date[], seenAt: Date): number {
  return dates.filter((at) => at > seenAt).length
}

/** Le chiffre posé sur la cloche : au-delà de 9, « 9+ ». */
export function countLabel(count: number): string {
  return count > 9 ? '9+' : String(count)
}

type DayLabel = 'Aujourd’hui' | 'Cette semaine' | 'Plus tôt'

/** Aujourd'hui · Cette semaine · Plus tôt — pour la cloche et pour le fil de la communauté. */
export function groupByDay<T extends { at: Date }>(
  views: T[],
  now: Date,
): { label: DayLabel; items: T[] }[] {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const weekStart = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 6)
  const groups: { label: DayLabel; items: T[] }[] = [
    { label: 'Aujourd’hui', items: [] },
    { label: 'Cette semaine', items: [] },
    { label: 'Plus tôt', items: [] },
  ]
  for (const view of views) {
    const index = view.at >= today ? 0 : view.at >= weekStart ? 1 : 2
    groups[index]?.items.push(view)
  }
  return groups.filter((group) => group.items.length > 0)
}
