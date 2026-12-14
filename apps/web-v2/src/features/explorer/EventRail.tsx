/**
 * QUOI     — une rangée du mur d'affiches : un titre, son nombre, et les affiches qui glissent de
 *            gauche à droite, au doigt comme à la souris ; sous chacune, le nom, la plage, la ville
 *            et les amis qui y vont.
 * POURQUOI — l'accueil se parcourt par thèmes (ajoutés récemment, puis par univers), chacun sur
 *            une ligne (maquette Explorer validée le 14/12/2026). Une rangée vide se tait.
 * ATTENTION — la maquette n'a ni étoile, ni « Nouveau », ni visages, ni flèches : la carte du mur
 *            n'est pas `ExploreCard`, qui sert aux résultats. Une rangée est une zone à défilement
 *            horizontal : exception assumée au « jamais de scroll interne ».
 */
import { Link } from 'react-router-dom'
import { Poster } from '@/components/ui/Poster'
import { formatDateRange } from '@/lib/dates'
import { eventPath } from '@/lib/event-path'
import { goersLine } from '@/lib/name-line'
import { useDragScroll } from '@/lib/useDragScroll'
import type { ExploreEvent } from './useExplorer'

interface EventRailProps {
  title: string
  subtitle: string
  events: ExploreEvent[]
}

function WallCard({ event }: { event: ExploreEvent }) {
  const dates = formatDateRange(event.startDate, event.endDate)
  const goers = goersLine(event.friends, { one: 'y va', many: 'y vont' })
  return (
    <Link className="wall-card" to={eventPath(event.slug)}>
      <Poster
        className="wall-card__poster"
        imageUrl={event.imageUrl}
        tags={event.tags}
        cover={{ name: event.name, city: event.city, dates }}
      />
      <span className="wall-card__info">
        <span className="wall-card__name">{event.name}</span>
        <span className="wall-card__meta">
          {dates} · {event.city}
        </span>
        {goers && (
          <span className="wall-card__goers">
            {goers.first}
            {goers.rest}
          </span>
        )}
      </span>
    </Link>
  )
}

export function EventRail({ title, subtitle, events }: EventRailProps) {
  const { dragging, handlers } = useDragScroll()
  if (events.length === 0) return null

  return (
    <section className="rail">
      <header className="rail__head">
        <h2 className="rail__title">{title}</h2>
        <p className="rail__subtitle">{subtitle}</p>
      </header>
      <div className={dragging ? 'rail__track rail__track--dragging' : 'rail__track'} {...handlers}>
        {events.map((event) => (
          <WallCard key={event.id} event={event} />
        ))}
      </div>
    </section>
  )
}
