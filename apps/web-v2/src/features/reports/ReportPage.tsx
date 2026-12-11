/**
 * QUOI     — l'écran du bilan d'une date (/bilans/:eventId) : en-tête, recettes et dépenses, ce
 *            qui a marché, ce qui est à améliorer, note, photos ; à droite le résumé, l'invitation
 *            à écrire un avis et « Supprimer ce bilan ».
 * POURQUOI — tout ce qu'on veut retrouver d'une date l'année suivante, au même endroit. Chaque
 *            changement s'enregistre aussitôt (useReport).
 * ATTENTION — une date qui n'est pas un bilan possible (pas inscrit, pas encore passée) renvoie
 *            vers Mes bilans. La grille (report-page.css) place le résumé à droite sur ordinateur,
 *            en tête sous le titre sur téléphone.
 */
import { ArrowRight, CalendarDays, Clock, Lock, MapPin, UserRound } from 'lucide-react'
import { Navigate, useParams } from 'react-router-dom'
import { Chip } from '@/components/ui/Chip'
import { useAuth } from '@/lib/auth'
import { durationLabel, formatDateRange } from '@/lib/dates'
import { useTransitionNavigate } from '@/lib/navigation'
import { useDeclarePageChrome } from '@/lib/page-chrome'
import { usePlan } from '@/lib/usePlan'
import { ClearReport } from './ClearReport'
import { Ledger } from './Ledger'
import { ReportNote } from './ReportNote'
import { ReportPhotos } from './ReportPhotos'
import { useDossier } from '@/features/event/useDossier'
import { ReportSummary } from './ReportSummary'
import { TagList } from './TagList'
import { useReport } from './useReport'
import { eventPath } from '@/lib/event-path'
import { LockRevenue } from './LockRevenue'

export function ReportPage() {
  const { eventId } = useParams<{ eventId: string }>()
  const { actor } = useAuth()
  const go = useTransitionNavigate()
  const { conquerant: pro } = usePlan() // les Bilans sont réservés à Conquérant
  // En gratuit, le bilan d'une date ne se lit pas : rien n'est chargé, on renvoie à Mes bilans.
  const { status, detail, saving, failures, writeError, actions } = useReport(
    pro ? eventId : undefined,
    actor?.id,
  )
  // L'objectif se fixe ici, après le festival (Uriel, 11/10/2026) : le dossier de la date le porte.
  const dossier = useDossier(pro ? eventId : undefined, actor?.id)
  useDeclarePageChrome({ poster: null, lead: null, back: '/bilans' })

  if (!pro || status === 'missing') return <Navigate to="/bilans" replace />
  if (status === 'error') {
    return (
      <div className="report-page">
        <p className="reports-page__note">Ce bilan n’a pas pu être chargé.</p>
      </div>
    )
  }
  if (!detail) return null

  const { date } = detail

  return (
    <div className="report-page">
      {/* Le titre, puis une rangée de puces : dates, lieu, durée, confidentialité (maquette 2603:249). */}
      <header className="report-page__header">
        <h1 className="report-page__title">{date.name}</h1>
        <div className="report-page__facts">
          <Chip icon={<CalendarDays size={14} strokeWidth={2} />}>
            {formatDateRange(date.startDate, date.endDate, 'long')} {date.startDate.getFullYear()}
          </Chip>
          <Chip icon={<MapPin size={14} strokeWidth={2} />}>{date.place}</Chip>
          <Chip icon={<Clock size={14} strokeWidth={2} />}>
            {durationLabel(date.startDate, date.endDate)}
          </Chip>
          {/* Le cadenas ne dit que « chiffré » ; en clair, c'est seulement privé. */}
          {date.secret === 'none' ? (
            <Chip icon={<UserRound size={14} strokeWidth={2} />}>Visible par toi seul</Chip>
          ) : (
            <Chip icon={<Lock size={14} strokeWidth={2} />}>Recettes chiffrées</Chip>
          )}
          <LockRevenue />
        </div>
      </header>

      <div className="report-page__summary">
        <ReportSummary
          detail={detail}
          saving={saving}
          goal={dossier.fields.revenueGoal}
          onSaveGoal={(goal) => void dossier.save({ revenueGoal: goal })}
        />
      </div>

      <div className="report-page__main">
        <section className="report-block">
          <h2 className="report-block__title">
            Recettes et dépenses{' '}
            <span className="report-block__hint">chaque ligne s’enregistre aussitôt</span>
          </h2>
          <Ledger key={failures} detail={detail} actions={actions} />
        </section>
        {writeError && (
          <p className="report-page__error" role="status">
            {writeError}
          </p>
        )}
        <TagList
          title="Ce qui a marché"
          tags={detail.wins}
          onAdd={(raw) => {
            actions.addTag('wins', raw)
          }}
          onRemove={(tag) => {
            actions.removeTag('wins', tag)
          }}
        />
        <TagList
          title="À améliorer la prochaine fois"
          tags={detail.improvements}
          onAdd={(raw) => {
            actions.addTag('improvements', raw)
          }}
          onRemove={(tag) => {
            actions.removeTag('improvements', tag)
          }}
        />
        <ReportNote key={failures} note={detail.note} onSave={actions.setNote} />
        <ReportPhotos
          photos={detail.photos}
          onAdd={actions.addPhoto}
          onRemove={actions.removePhoto}
        />
      </div>

      <div className="report-page__extras">
        <div className="report-review">
          <span className="report-review__title">Et pour les autres exposants ?</span>
          <span className="report-review__text">
            Ton avis public les aide à choisir leurs dates. Ton identité reste protégée : seuls tes
            amis exposants voient ton nom.
          </span>
          <button
            type="button"
            className="report-review__link"
            onClick={() => go(eventPath(date.eventId, 'avis'))}
          >
            Écrire un avis
            <ArrowRight size={13} strokeWidth={2} />
          </button>
        </div>
        {detail.reportId && <ClearReport onClear={actions.clear} />}
      </div>
    </div>
  )
}
