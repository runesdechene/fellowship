/**
 * QUOI     — une carte de l'Explorer : l'affiche (« Nouveau » si la date vient d'être ajoutée,
 *            l'étoile « Repérer » en haut à droite), le nom, la plage, la ville, et les amis qui y
 *            vont — leurs visages sur la même ligne que leurs noms (Uriel, 19/10/2026).
 * POURQUOI — on parcourt l'Explorer à l'affiche, comme le calendrier ; l'étoile pose la date en
 *            « Intéressé » sans quitter l'écran.
 *            Une date passée dit son année et ni sa ville ni ses amis (maquette 2584:504) ; son
 *            étoile reste, comme le statut sur la fiche d'une date passée.
 * ATTENTION — une date déjà engagée (dossier envoyé, inscrit) garde son étoile pleine et ne se
 *            retire pas d'ici : ça se fait sur la fiche.
 */
import { Check, Star } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Avatar, AvatarStack } from '@/components/ui/Avatar'
import { PosterArt } from '@/components/ui/PosterArt'
import { formatDateRange, formatPastRange } from '@/lib/dates'
import { goersLine } from '@/lib/name-line'
import type { ExploreEvent } from './useExplorer'
import { eventPath } from '@/lib/event-path'

const MAX_FACES = 3

interface ExploreCardProps {
  event: ExploreEvent
  onMark: (event: ExploreEvent) => void
  past?: boolean
}

/** Les amis qui y vont : leurs visages, puis leurs noms. Aussi sous les affiches du mur. */
export function Goers({ friends }: { friends: ExploreEvent['friends'] }) {
  const goers = goersLine(friends, { one: 'y va', many: 'y vont' })
  if (!goers) return null
  return (
    <span className="explore-card__goers">
      <AvatarStack>
        {friends.slice(0, MAX_FACES).map((friend) => (
          <Avatar
            key={friend.id}
            className="explore-card__face"
            src={friend.avatarUrl}
            name={friend.name}
          />
        ))}
      </AvatarStack>
      <span>
        <b>{goers.first}</b>
        {goers.rest}
      </span>
    </span>
  )
}

export function ExploreCard({ event, onMark, past = false }: ExploreCardProps) {
  const engaged = event.myStatus !== null && event.myStatus !== 'interesse'
  const marked = event.myStatus !== null
  const registered = event.myStatus === 'inscrit' || event.myStatus === 'confirme'

  return (
    <article className="explore-card">
      <Link to={eventPath(event.slug)} className="explore-card__link">
        <PosterArt
          eventId={event.id}
          imageUrl={event.imageUrl}
          tags={event.tags}
          cover={{
            name: event.name,
            city: event.city,
            dates: formatDateRange(event.startDate, event.endDate),
          }}
          daysAway={0}
          badge={event.isNew ? 'Nouveau' : null}
        />
      </Link>
      <button
        type="button"
        className="explore-card__star"
        aria-pressed={marked}
        aria-label={marked ? 'Retirer de mes repérages' : 'Repérer cette date'}
        title={engaged ? 'Déjà dans ton calendrier' : undefined}
        disabled={engaged}
        onClick={() => {
          onMark(event)
        }}
      >
        <Star size={18} strokeWidth={2} />
      </button>
      <Link to={eventPath(event.slug)} className="explore-card__info">
        <span className="explore-card__row">
          <span className="explore-card__name">{event.name}</span>
          {registered && (
            <span className="explore-card__chip">
              <Check size={11} strokeWidth={2.4} />
              Inscrit
            </span>
          )}
        </span>
        <span className="explore-card__meta">
          {past
            ? formatPastRange(event.startDate, event.endDate)
            : `${formatDateRange(event.startDate, event.endDate)} · ${event.city} (${event.department})`}
        </span>
        {!past && <Goers friends={event.friends} />}
      </Link>
    </article>
  )
}
