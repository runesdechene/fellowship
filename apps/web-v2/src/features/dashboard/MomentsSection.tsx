/**
 * QUOI     — « Ça bouge » : sous les prochaines dates, la rangée défilante des moments du réseau,
 *            qui se tire à la souris comme au doigt, ses flèches et la carte « Voir les autres ».
 * POURQUOI — les exposants trouvaient le tableau de bord immobile : l'activité de leur réseau le
 *            change d'un jour à l'autre (Uriel, 01/12/2026).
 * ATTENTION — rien à montrer, ou une lecture ratée : la section se tait.
 */
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { useMemo, useRef } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/lib/auth'
import { canFollow } from '@/lib/community'
import { useDragScroll } from '@/lib/useDragScroll'
import type { Moment } from '@/lib/moments'
import { useOfficials } from '@/lib/useOfficials'
import { ArrivalMoment, PosterMoment, ReviewMoment } from './MomentCard'
import { useMoments } from './useMoments'

const MAX_CARDS = 8

export function MomentsSection() {
  const { actor, person, entities } = useAuth()
  const { data, follow } = useMoments(actor?.id)
  const officials = useOfficials()
  const rail = useRef<HTMLDivElement>(null)
  const { dragging, handlers } = useDragScroll()
  const own = useMemo(
    () =>
      new Set([...entities.map((entity) => entity.actor_id), ...(person ? [person.actor_id] : [])]),
    [entities, person],
  )

  if (!data || data.moments.length === 0) return null

  const now = new Date()
  const extra = data.moments.length - MAX_CARDS
  const title = data.scope === 'reseau' ? 'Ça bouge dans ton réseau' : 'Ça bouge sur Fellowship'

  /** Une flèche avance d'une rangée entière ; l'aimantation cale sur une carte. */
  function slide(direction: 1 | -1) {
    const element = rail.current
    element?.scrollBy({ left: direction * element.clientWidth, behavior: 'smooth' })
  }

  function card(moment: Moment) {
    const { line } = moment
    if (line.kind === 'arrival') {
      return (
        line.who && (
          <ArrivalMoment
            key={line.id}
            moment={moment}
            now={now}
            person={line.who}
            followable={canFollow(line.who.id, data?.followed ?? new Set(), own, officials)}
            onFollow={follow}
          />
        )
      )
    }
    if (!line.event) return null
    const Card = line.kind === 'review' ? ReviewMoment : PosterMoment
    return <Card key={line.id} moment={moment} now={now} event={line.event} />
  }

  return (
    <section className="dashboard__section moments" aria-label={title}>
      <div className="moments__head">
        <h2 className="dashboard__section-title moments__title">{title}</h2>
        <span className="moments__arrows">
          <button type="button" onClick={() => slide(-1)} aria-label="Moments précédents">
            <ArrowLeft size={16} strokeWidth={2} />
          </button>
          <button type="button" onClick={() => slide(1)} aria-label="Moments suivants">
            <ArrowRight size={16} strokeWidth={2} />
          </button>
        </span>
      </div>
      <div
        className={dragging ? 'moments__rail moments__rail--dragging' : 'moments__rail'}
        ref={rail}
        {...handlers}
      >
        {data.moments.slice(0, MAX_CARDS).map(card)}
        <Link className="moment moment--more" to="/communaute">
          {extra > 0
            ? `Voir ${extra === 1 ? 'la dernière' : `les ${String(extra)} autres`}`
            : 'Voir ma communauté'}
        </Link>
      </div>
    </section>
  )
}
