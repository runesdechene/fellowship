/**
 * QUOI     — le bas de la page Prospection : les mails envoyés ces 7 derniers jours, et où on en est
 *            sur l'ensemble des exposants repérés.
 * POURQUOI — « une vraie vision d'ensemble » (Uriel, 11/12/2026, maquette Claude Design). Un mail
 *            quitte « Envoyés récemment » au bout de 7 jours, et sans réponse passe « À relancer ».
 */
import type { CSSProperties } from 'react'
import { CircleAlert } from 'lucide-react'
import { Link } from 'react-router-dom'
import { counted } from '@/lib/admin-home'
import { timeAgo } from '@/lib/dates'
import { PROGRESS_PARTS, recentState, templateLabel, type progressOf } from '@/lib/prospection'
import { Who } from './Who'
import type { Sent } from './useProspection'

export function RecentSection({ recent, now }: { recent: Sent[]; now: Date }) {
  return (
    <section className="prospection-section" aria-labelledby="prospection-recent">
      <div>
        <div className="prospection-section__head">
          <h2 id="prospection-recent" className="prospection-section__title">
            Envoyés récemment
          </h2>
          <Link to="/admin/prospects?filtre=contactes" className="prospection-section__link">
            Tous les envois dans Prospects
          </Link>
        </div>
        <p className="prospection-soft">
          Les 7 derniers jours. Passé ce délai sans réponse, le mail part dans « À relancer ».
        </p>
      </div>
      {recent.length ? (
        <ul className="admin-card prospection-list">
          {recent.map((mail) => {
            const state = recentState(mail.delivery, mail.etat)
            return (
              <li key={mail.id} className="prospection-row">
                <Who name={mail.name} brand={mail.brand} />
                <p className="prospection-row__excerpt prospection-soft">
                  {mail.template ? `${templateLabel(mail.template)}, ` : ''}
                  {timeAgo(new Date(mail.at), now)}
                </p>
                <span
                  className={`prospection-pill prospection-pill--${state.tone} prospection-row__go`}
                >
                  {state.tone === 'brique' && (
                    <CircleAlert size={12} strokeWidth={2.4} aria-hidden="true" />
                  )}
                  {state.label}
                </span>
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="prospection-soft">Aucun mail parti ces 7 derniers jours.</p>
      )}
    </section>
  )
}

export function ProgressSection({ progress }: { progress: ReturnType<typeof progressOf> }) {
  const { total, contacted, counts, bounced, weeksLeft } = progress
  return (
    <section className="prospection-section" aria-labelledby="prospection-progress">
      <h2 id="prospection-progress" className="prospection-section__title">
        Où on en est
      </h2>
      <div className="admin-card prospection-progress">
        <p className="prospection-progress__lede">
          Sur {counted(total, 'exposant repéré', 'exposants repérés')},{' '}
          <strong>
            {counted(contacted, 'a reçu un premier mail', 'ont reçu un premier mail')}
          </strong>
          . {counted(counts.a_repondu, 'a répondu', 'ont répondu')}, et{' '}
          {counted(counts.compte, 'a son compte Fellowship', 'ont leur compte Fellowship')}.
        </p>
        <div
          className="prospection-progress__bar"
          role="img"
          aria-label={PROGRESS_PARTS.map((p) => counted(counts[p.key], p.one, p.many)).join(', ')}
        >
          {PROGRESS_PARTS.map((part) => (
            <span
              key={part.key}
              className={`prospection-progress__part prospection-progress__part--${part.key.replaceAll('_', '-')}`}
              style={{ '--share': counts[part.key] } as CSSProperties}
            />
          ))}
        </div>
        <ul className="prospection-progress__legend">
          {PROGRESS_PARTS.map((part) => (
            <li key={part.key}>
              <span
                className={`prospection-progress__swatch prospection-progress__part--${part.key.replaceAll('_', '-')}`}
                aria-hidden="true"
              />
              {counted(counts[part.key], part.one, part.many)}
            </li>
          ))}
        </ul>
        <div className="prospection-progress__foot">
          <span>
            À dix par jour ouvré, il reste{' '}
            <strong>{counted(weeksLeft, 'semaine', 'semaines')}</strong> de prospects joignables
            avant d’avoir besoin de nouveaux festivals.
          </span>
          {bounced > 0 && (
            <Link to="/admin/prospects" className="prospection-progress__alert">
              <CircleAlert size={14} strokeWidth={2.2} aria-hidden="true" />
              {counted(bounced, 'adresse en échec', 'adresses en échec')} à corriger
            </Link>
          )}
        </div>
      </div>
    </section>
  )
}
