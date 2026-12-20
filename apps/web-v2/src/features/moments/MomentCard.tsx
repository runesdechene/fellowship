/**
 * QUOI     — une carte « moment » : un festival qui bouge (affiche en plein cadre, qui l'a
 *            ajouté, qui y va, qui s'y intéresse), une arrivée (le portrait en grand et
 *            « Suivre et saluer ») ou un avis (la note en géant). Sur un festival, chaque ligne
 *            de moins d'une semaine finit par une mini gélule « New ».
 * POURQUOI — planche D de la maquette « Fellowship, ça bouge dans ton réseau » (Uriel,
 *            01/12/2026) : une forme par type de nouvelle, sans boîtes ni lignes.
 * ATTENTION — un avis sans auteur reste « Un exposant » : la base protège son identité.
 */
import { Check, FolderInput, Plus, Star } from 'lucide-react'
import { useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { Avatar, AvatarStack } from '@/components/ui/Avatar'
import { Poster } from '@/components/ui/Poster'
import type { FeedEvent, FeedPerson } from '@/lib/community'
import { formatDateRange, parseSqlDate, timeAgo } from '@/lib/dates'
import { eventPath } from '@/lib/event-path'
import { actorNames, festivalActs, type Gesture, type Moment } from '@/lib/moments'
import { posterThumb } from '@/lib/poster-thumb'
import { useArrivalLook } from './useArrivalLook'

const MAX_FACES = 3

/** L'icône de chaque geste ; « Intéressé » et le dossier ont la leur sur la fiche. */
const GESTURE_ICONS: Record<Gesture, typeof Check> = {
  added: Plus,
  going: Check,
  applied: FolderInput,
  interested: Star,
}

interface CardProps {
  moment: Moment
  now: Date
}

function when(event: FeedEvent): string {
  const dates = formatDateRange(parseSqlDate(event.startDate), parseSqlDate(event.endDate), 'long')
  return event.city ? `${dates} à ${event.city}` : dates
}

/** Un festival qui bouge : l'affiche porte la carte, les visages puis une ligne par geste. */
export function PosterMoment({ moment, now, event }: CardProps & { event: FeedEvent }) {
  const acts = festivalActs(moment, now)
  // Chaque visage une fois, même s'il a deux lignes.
  const faces = [
    ...new Map(acts.flatMap((act) => act.people).map((person) => [person.id, person])).values(),
  ]
  return (
    <Link className="moment moment--poster" to={eventPath(event.id)}>
      <Poster imageUrl={event.imageUrl} tags={event.tags} className="moment__poster" />
      <span className="moment__caption">
        <AvatarStack>
          {faces.slice(0, MAX_FACES).map((person) => (
            <Avatar
              key={person.id}
              className="moment__face"
              src={person.avatarUrl}
              name={person.name}
            />
          ))}
        </AvatarStack>
        <span className="moment__sentence">{event.name}</span>
        {acts.map((act) => {
          const Icon = GESTURE_ICONS[act.gesture]
          return (
            <span
              key={`${act.verbs}/${act.people[0]?.id ?? ''}/${String(act.isNew)}`}
              className="moment__gesture"
            >
              <Icon size={14} strokeWidth={2} aria-hidden="true" />
              <span>
                {actorNames(act.people)} {act.verbs}
                {act.isNew && <span className="moment__new">New</span>}
              </span>
            </span>
          )
        })}
        <span className="moment__meta">{when(event)}</span>
      </span>
    </Link>
  )
}

export function ReviewMoment({ moment, now, event }: CardProps & { event: FeedEvent }) {
  const { line } = moment
  return (
    <Link className="moment moment--review" to={eventPath(event.id)}>
      <span className="moment__time">{timeAgo(line.at, now)}</span>
      {line.stars !== null && (
        <span className="moment__score">
          {line.stars}
          <small>/5</small>
        </span>
      )}
      {line.comment && <span className="moment__quote">« {line.comment} »</span>}
      <span className="moment__review-foot">
        {line.who?.name ?? 'Un exposant'} a noté
        <b>{event.name}</b>
      </span>
    </Link>
  )
}

interface ArrivalProps extends CardProps {
  person: FeedPerson
  /** Faux pour un compte déjà suivi, officiel ou à soi. */
  followable: boolean
  onFollow: (id: string) => Promise<boolean>
}

export function ArrivalMoment({ moment, now, person, followable, onFollow }: ArrivalProps) {
  const [answer, setAnswer] = useState<'none' | 'sent' | 'failed'>('none')
  const { banner, tint } = useArrivalLook(person.id, person.avatarUrl)

  async function salute() {
    setAnswer('sent')
    if (!(await onFollow(person.id))) setAnswer('failed')
  }

  return (
    <article
      className={banner ? 'moment moment--arrival moment--banner' : 'moment moment--arrival'}
      style={{ '--moment-tint': tint ?? undefined } as CSSProperties}
    >
      {banner && (
        <img
          className="moment__banner"
          style={{ '--moment-banner-position': `${String(banner.position)}%` } as CSSProperties}
          src={posterThumb(banner.url, 800, 80)}
          alt=""
        />
      )}
      <span className="moment__time">{timeAgo(moment.line.at, now)}</span>
      <Avatar className="moment__portrait" src={person.avatarUrl} name={person.name} />
      <span className="moment__sentence">
        {person.slug ? (
          <Link className="moment__stretched" to={`/${person.slug}`}>
            {person.name}
          </Link>
        ) : (
          person.name
        )}{' '}
        vient d’arriver
      </span>
      {moment.line.detail && <span className="moment__meta">{moment.line.detail}</span>}
      {answer === 'failed' && (
        <span className="moment__meta" role="alert">
          Pas envoyé, réessaie
        </span>
      )}
      {answer === 'sent' ? (
        <span className="moment__button" role="status">
          <Check size={15} strokeWidth={2.2} />
          Abonné et salué
        </span>
      ) : (
        followable && (
          <button
            type="button"
            className="moment__button"
            onClick={() => void salute()}
            aria-label={`Suivre et saluer ${person.name}`}
          >
            Suivre et saluer
          </button>
        )
      )}
    </article>
  )
}
