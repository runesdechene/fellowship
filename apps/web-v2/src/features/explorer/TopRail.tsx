/**
 * QUOI     — « Les plus suivis » : les dix festivals que le plus d'exposants ont posés dans leur
 *            calendrier, affiche seule, un grand numéro qui dépasse à sa droite (Uriel, 14/12).
 * POURQUOI — maquette Explorer validée le 14/12/2026 : « ceux où il y aura du monde ».
 * ATTENTION — glisse à l'horizontale comme les autres rangées (exception assumée au scroll
 *            unique). Le numéro est décoratif ; le lien dit le rang au lecteur d'écran.
 */
import { Link } from 'react-router-dom'
import { Poster } from '@/components/ui/Poster'
import { formatDateRange } from '@/lib/dates'
import { eventPath } from '@/lib/event-path'
import { useDragScroll } from '@/lib/useDragScroll'
import type { ExploreEvent } from './useExplorer'

export function TopRail({ events }: { events: ExploreEvent[] }) {
  const { dragging, handlers } = useDragScroll()
  if (events.length === 0) return null
  return (
    <section className="rail rail--top">
      <header className="rail__head">
        <h2 className="rail__title rail__title--top">Les plus suivis</h2>
        <p className="rail__subtitle">ceux où il y aura du monde</p>
      </header>
      <div className={dragging ? 'rail__track rail__track--dragging' : 'rail__track'} {...handlers}>
        {events.map((event, index) => (
          <Link
            key={event.id}
            className="top-card"
            to={eventPath(event.slug)}
            aria-label={`${String(index + 1)}. ${event.name}`}
          >
            <Poster
              className="top-card__poster"
              imageUrl={event.imageUrl}
              tags={event.tags}
              cover={{
                name: event.name,
                city: event.city,
                dates: formatDateRange(event.startDate, event.endDate),
              }}
            />
            <span className="top-card__rank" aria-hidden>
              {index + 1}
            </span>
          </Link>
        ))}
      </div>
    </section>
  )
}
