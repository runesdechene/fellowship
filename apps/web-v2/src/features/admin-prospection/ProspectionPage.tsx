/**
 * QUOI     — la page Prospection (`/admin/prospection`) : la date, les trois choses du matin, les
 *            réponses qui attendent, le lot du jour, les relances, et ce qu'il reste à contacter.
 * POURQUOI — « on se connecte le matin, on sait exactement ce qu'on doit faire » (Uriel,
 *            11/12/2026, maquette Claude Design « Prospection — la page du matin »). La page
 *            Prospects ne sert plus qu'à voir chacun en détail.
 */
import { Check } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Avatar } from '@/components/ui/Avatar'
import { counted } from '@/lib/admin-home'
import { formatDayMonth, formatWeekdayDayMonth, parseSqlDate, timeAgo } from '@/lib/dates'
import { morningLine, toneOf } from '@/lib/prospection'
import { LotCard } from './LotCard'
import { useProspection, type Reply, type Relance } from './useProspection'

interface Step {
  pill: string
  tone: 'bleu' | 'terre' | 'ocre'
  title: string
  sub: string
  done: boolean
}

export function ProspectionPage() {
  const { data, error, reload } = useProspection()
  if (error) return <p className="admin-page__error">{error}</p>
  if (!data) return null

  const now = new Date()
  const { replies, drafts, templates, relances } = data
  const steps: Step[] = [
    {
      pill: 'Réponse',
      tone: 'bleu',
      title: counted(replies.length, 'réponse', 'réponses'),
      sub: replies.length ? 'à lire et répondre' : 'aucune en attente',
      done: replies.length === 0,
    },
    {
      pill: 'Premier e-mail',
      tone: 'terre',
      title: counted(drafts.length, 'premier mail', 'premiers mails'),
      sub: drafts.length ? 'à valider' : 'lot du jour envoyé',
      done: drafts.length === 0,
    },
    {
      pill: 'Relance',
      tone: 'ocre',
      title: counted(relances.length, 'relance', 'relances'),
      sub: relances.length ? 'à faire' : 'aucune',
      done: relances.length === 0,
    },
  ]
  const day = formatWeekdayDayMonth(now)

  return (
    <div className="admin-page prospection">
      <header className="admin-home__head">
        <h1 className="admin-home__title">{day.charAt(0).toUpperCase() + day.slice(1)}</h1>
        <p className="admin-page__lede">{morningLine(steps.filter((s) => !s.done).length)}</p>
      </header>

      <ol className="prospection-steps">
        {steps.map((step) => (
          <li key={step.pill} className="prospection-step" data-done={step.done || undefined}>
            <span className="prospection-step__mark" aria-hidden="true">
              {step.done && <Check size={14} strokeWidth={3} />}
            </span>
            <span>
              <span className={`prospection-pill prospection-pill--${step.tone}`}>{step.pill}</span>
              <span className="prospection-step__title">{step.title}</span>
              <span className="prospection-soft">{step.sub}</span>
            </span>
          </li>
        ))}
      </ol>

      <section className="prospection-section" aria-labelledby="prospection-replies">
        <div className="prospection-section__head">
          <h2 id="prospection-replies" className="prospection-section__title">
            Ils ont répondu
          </h2>
          {data.unclassified > 0 && (
            <Link to="/admin/prospects/non-classes" className="prospection-section__link">
              {counted(data.unclassified, 'réponse sans prospect', 'réponses sans prospect')} à
              ranger
            </Link>
          )}
        </div>
        {replies.length ? (
          <ul className="admin-card prospection-list">
            {replies.map((reply) => (
              <ReplyRow key={reply.prospect_id} reply={reply} now={now} />
            ))}
          </ul>
        ) : (
          <p className="prospection-soft">Personne n’attend de réponse.</p>
        )}
      </section>

      <section className="prospection-section" aria-labelledby="prospection-lot">
        <div>
          <h2 id="prospection-lot" className="prospection-section__title">
            Le lot du jour
          </h2>
          <p className="prospection-soft">
            Préparé chaque matin par le Prospecteur avec ton modèle « Démarchage » ; change-le sur
            une ligne si tu connais la personne. Envoyé depuis uriel@equipe.flw.sh.
          </p>
        </div>
        <LotCard drafts={drafts} templates={templates} onChange={reload} />
      </section>

      {relances.length > 0 && (
        <section className="prospection-section" aria-labelledby="prospection-relances">
          <div>
            <h2 id="prospection-relances" className="prospection-section__title">
              À relancer
            </h2>
            <p className="prospection-soft">Marqués « à relancer » sur leur fiche.</p>
          </div>
          <ul className="admin-card prospection-list">
            {relances.map((relance) => (
              <RelanceRow key={relance.id} relance={relance} />
            ))}
          </ul>
        </section>
      )}

      <p className="prospection-foot">
        Restent {counted(data.left, 'exposant', 'exposants')} à contacter. Le détail de chacun est
        dans <Link to="/admin/prospects">Prospects</Link>.
      </p>
    </div>
  )
}

function Who({ name, brand }: { name: string | null; brand: string | null }) {
  return (
    <>
      <Avatar
        name={name ?? brand}
        className={`prospection-avatar avatar--tone-${toneOf(brand ?? name ?? '')}`}
      />
      <span className="prospection-row__who">
        <span className="prospection-name">{name ?? brand ?? 'Sans nom'}</span>{' '}
        {name && <span className="prospection-soft">{brand}</span>}
      </span>
    </>
  )
}

function ReplyRow({ reply, now }: { reply: Reply; now: Date }) {
  return (
    <li className="prospection-row">
      <Who name={reply.name} brand={reply.brand} />
      <span className="prospection-row__when">{timeAgo(new Date(reply.at), now)}</span>
      <p className="prospection-row__excerpt">« {reply.body_text.trim().split('\n')[0]} »</p>
      <Link to={`/admin/prospects/${reply.prospect_id}`} className="button prospection-row__go">
        Répondre
      </Link>
    </li>
  )
}

function RelanceRow({ relance }: { relance: Relance }) {
  return (
    <li className="prospection-row">
      <Who name={relance.name} brand={relance.brand} />
      <p className="prospection-row__excerpt">
        {relance.contacted_on
          ? `Premier mail le ${formatDayMonth(parseSqlDate(relance.contacted_on))}`
          : 'Jamais contacté'}
      </p>
      <Link
        to={`/admin/prospects/${relance.id}?modele=relance`}
        className="button prospection-row__go"
      >
        Relancer
      </Link>
    </li>
  )
}
