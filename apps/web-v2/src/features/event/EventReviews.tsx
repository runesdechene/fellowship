/**
 * QUOI     — le bloc « Avis des exposants » de la fiche : la note globale en serif et ses étoiles,
 *            le détail (affluence, organisation, rentabilité), puis les avis rangés par édition,
 *            la plus récente en tête (un extrait, puis tout).
 * POURQUOI — les exposants choisissent leurs dates sur l'avis des autres ; la note se lit d'un
 *            coup, l'extrait donne le ton (maquette 2518:233 : la terre en petites touches).
 * ATTENTION — l'auteur d'un avis ne se nomme que si la base l'autorise (reviewSignature). Le
 *            détail porte le badge Pro : en gratuit, il passe sous un voile ; la note globale et
 *            la lecture des avis restent ouvertes (Dev.md, 07/10/2026).
 */
import { ArrowRight, Pencil, ShieldCheck } from 'lucide-react'
import { ProBadge } from '@/components/ui/ProBadge'
import { ProVeil } from '@/components/ui/ProVeil'
import { useTransitionNavigate } from '@/lib/navigation'
import { usePlan } from '@/lib/usePlan'
import { useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { Stars } from '@/components/ui/Stars'
import { byEdition, formatScore, reviewSignature, type ReviewEdition } from '@/lib/reviews'
import type { EventReview } from './useEventReviews'
import { useEventReviews } from './useEventReviews'
import { eventPath } from '@/lib/event-path'
import { useReviewTarget, type ReviewedDate } from './useReviewTarget'

function Quote({ review }: { review: EventReview }) {
  return (
    <figure className="reviews__quote reviews__quote--warm">
      <blockquote>« {review.comment} »</blockquote>
      <figcaption>
        <ShieldCheck size={12} strokeWidth={1.8} />
        {reviewSignature(review)}
      </figcaption>
    </figure>
  )
}

interface EventReviewsProps extends ReviewedDate {
  viewerId: string | null | undefined
}

/** Le titre d'une édition (son année, sa note, son nombre d'avis) et les avis qu'on lui passe. */
function Edition({
  edition,
  quotes,
}: {
  edition: ReviewEdition<EventReview>
  quotes: EventReview[]
}) {
  return (
    <div className="reviews__edition">
      <div className="reviews__edition-head">
        <h3>Édition {edition.year}</h3>
        <Stars score={edition.overall} />
        <span>{formatScore(edition.overall)}</span>
        <span className="reviews__edition-count">{edition.reviews.length} avis</span>
      </div>
      {quotes.map((review) => (
        <Quote key={review.id} review={review} />
      ))}
    </div>
  )
}

const commented = (edition: ReviewEdition<EventReview>) =>
  edition.reviews.filter((review) => review.comment)

/** Le détail des notes : affluence, organisation, rentabilité. */
function ScoreBars({
  scores,
}: {
  scores: { affluence: number; organisation: number; rentabilite: number }
}) {
  return (
    <>
      {(
        [
          ['Affluence', scores.affluence],
          ['Organisation', scores.organisation],
          ['Rentabilité', scores.rentabilite],
        ] as const
      ).map(([label, value]) => (
        <div key={label} className="reviews__bar-row">
          <span>{label}</span>
          <span className="reviews__bar" style={{ '--bar': String(value / 5) } as CSSProperties} />
          <b>{formatScore(value)}</b>
        </div>
      ))}
    </>
  )
}

export function EventReviews({ viewerId, ...date }: EventReviewsProps) {
  const { scores, reviews, error } = useEventReviews(date.eventId, viewerId)
  const target = useReviewTarget(date, viewerId)
  const { pro } = usePlan()
  const go = useTransitionNavigate()
  const [open, setOpen] = useState(false)
  const [latest, ...older] = byEdition(reviews)
  const total = reviews.filter((review) => review.comment).length
  const [first, ...rest] = latest ? commented(latest) : []
  const hidden = total - (first ? 1 : 0)
  const mine = reviews.some((review) => review.isSelf && review.eventId === target?.eventId)

  if (!scores && !target && !error) return null

  return (
    <section className="event-page__block">
      <h2 className="event-page__block-title">
        Avis des exposants
        {scores && <span className="event-page__block-hint">{scores.count} avis</span>}
      </h2>

      {error && <p className="event-page__state">{error}</p>}

      {scores ? (
        <div className="reviews__scores reviews__scores--warm">
          <div className="reviews__overall">
            <span className="reviews__score">{formatScore(scores.overall)}</span>
            <Stars score={scores.overall} />
            <span className="reviews__caption">note globale</span>
          </div>
          <div className="reviews__detail">
            <span className="reviews__caption">
              Le détail <ProBadge />
            </span>
            {pro ? (
              <ScoreBars scores={scores} />
            ) : (
              <ProVeil
                invitation={
                  <button type="button" className="reports__invite" onClick={() => go('/pro')}>
                    Voir le détail avec l’Éclaireur
                    <ArrowRight size={14} strokeWidth={2} />
                  </button>
                }
              >
                <ScoreBars scores={scores} />
              </ProVeil>
            )}
          </div>
        </div>
      ) : (
        !error && <p className="event-page__state">Personne n’a encore noté cette date.</p>
      )}

      {older.length > 0 && (
        <p className="reviews__caption">
          Les éditions les plus récentes comptent davantage dans la note.
        </p>
      )}

      {latest && (
        <div>
          <Edition edition={latest} quotes={first ? [first] : []} />
          <div className={open ? 'reviews__more reviews__more--open' : 'reviews__more'}>
            <div>
              {rest.map((review) => (
                <Quote key={review.id} review={review} />
              ))}
              {older.map((edition) => (
                <Edition key={edition.eventId} edition={edition} quotes={commented(edition)} />
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="reviews__actions">
        {(hidden > 0 || older.length > 0) && (
          <button
            type="button"
            className="reviews__link"
            aria-expanded={open}
            onClick={() => {
              setOpen((value) => !value)
            }}
          >
            {open ? 'Replier les avis' : `Lire les ${String(scores?.count ?? total)} avis`}
            <ArrowRight size={13} strokeWidth={2} />
          </button>
        )}
        {target && (
          <Link className="reviews__link" to={eventPath(target.key, 'avis')}>
            <Pencil size={13} strokeWidth={2} />
            {mine ? 'Modifier mon avis' : 'Donner mon avis'} sur {target.year}
          </Link>
        )}
      </div>
    </section>
  )
}
