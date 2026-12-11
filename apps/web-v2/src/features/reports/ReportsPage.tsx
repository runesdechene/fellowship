/**
 * QUOI     — l'écran « Mes bilans » (/bilans?annee=2026) : la carte de l'année, le bénéfice par
 *            mois et la liste des dates.
 * POURQUOI — comparer ses saisons et retrouver chaque bilan. L'année vit dans l'adresse : le
 *            retour arrière du navigateur ramène à l'année d'avant.
 * ATTENTION — l'écran n'affiche que ce que useReports charge et lib/reports.ts calcule. En
 *            gratuit, tout passe sous un voile avec l'invitation Pro : les vraies données s'il y
 *            en a (saisies pendant une période Pro), sinon un exemple (sampleReports). En Pro, le
 *            bandeau « Chiffre tes recettes » (RevenueBanner) se glisse dans l'en-tête : entre le
 *            titre et les années sur téléphone, sous les deux sur ordinateur (reports-page.css).
 */
import { Lock, UserRound } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { ProVeil } from '@/components/ui/ProVeil'
import { Segmented } from '@/components/ui/Segmented'
import { useAuth } from '@/lib/auth'
import { useDeclarePageChrome } from '@/lib/page-chrome'
import { useRevenueKey } from '@/lib/revenue-key'
import { yearSummary } from '@/lib/reports'
import { usePlan } from '@/lib/usePlan'
import { ReportsInvitation } from './ReportsInvitation'
import { RevenueBanner } from './RevenueBanner'
import { sampleReports } from './sampleReports'
import { MonthlyChart } from './MonthlyChart'
import { ReportsTable } from './ReportsTable'
import { YearCard } from './YearCard'
import { useReports } from './useReports'
import { LockRevenue } from './LockRevenue'

/** L'année de l'adresse, ou l'année en cours si elle manque ou ne veut rien dire. */
function yearFrom(raw: string | null): number {
  const year = Number(raw)
  return Number.isInteger(year) && year > 1900 ? year : new Date().getFullYear()
}

export function ReportsPage() {
  const { actor } = useAuth()
  const [params, setParams] = useSearchParams()
  const year = yearFrom(params.get('annee'))
  const { status, years, dates, previousYearRevenue } = useReports(actor?.id, year)
  const { conquerant: pro } = usePlan() // les Bilans sont réservés à Conquérant
  const { status: keyStatus } = useRevenueKey()
  useDeclarePageChrome({ poster: null, lead: null, back: '/' })

  // L'année affichée reste proposée même sans date, pour qu'on voie où l'on est.
  const choices = years.includes(year) ? years : [year, ...years].sort((a, b) => b - a)

  return (
    <div className="reports-page">
      <header className="reports-page__header">
        <div>
          <h1 className="reports-page__title">Mes bilans</h1>
          <p className="reports-page__private">
            {/* Le cadenas ne dit que « chiffré » ; en clair, c'est seulement privé. */}
            {keyStatus === 'none' ? (
              <UserRound size={13} strokeWidth={2} />
            ) : (
              <Lock size={13} strokeWidth={2} />
            )}
            Visibles par toi seul
            {keyStatus !== 'none' && (
              <span className="reports-page__private-more">
                {' '}
                — tes recettes sont chiffrées, personne d’autre ne peut les lire
              </span>
            )}
            <LockRevenue />
          </p>
        </div>
        {pro && <RevenueBanner />}
        {choices.length > 1 && (
          <Segmented
            label="Année"
            options={choices.map((value) => ({ value: String(value), label: String(value) }))}
            value={String(year)}
            onChange={(next) => {
              setParams({ annee: next }, { replace: true })
            }}
          />
        )}
      </header>

      {status === 'loading' && <p className="reports-page__note">Chargement de tes bilans…</p>}
      {status === 'error' && (
        <p className="reports-page__note">Tes bilans n’ont pas pu être chargés.</p>
      )}
      {status === 'ready' && !pro && (
        <ProVeil invitation={<ReportsInvitation />}>
          <ReportsContent
            summary={yearSummary(
              dates.length > 0 ? dates : sampleReports(year),
              previousYearRevenue,
            )}
            dates={dates.length > 0 ? dates : sampleReports(year)}
            year={year}
          />
        </ProVeil>
      )}
      {status === 'ready' && pro && dates.length === 0 && (
        <p className="reports-page__note">Aucune date en {year}.</p>
      )}
      {status === 'ready' && pro && dates.length > 0 && (
        <ReportsContent
          summary={yearSummary(dates, previousYearRevenue)}
          dates={dates}
          year={year}
        />
      )}
    </div>
  )
}

function ReportsContent({
  summary,
  dates,
  year,
}: {
  summary: ReturnType<typeof yearSummary>
  dates: Parameters<typeof yearSummary>[0]
  year: number
}) {
  return (
    <>
      <YearCard summary={summary} year={year} />
      <section className="reports-page__section">
        <h2 className="reports-page__section-title">Bénéfice par mois</h2>
        <MonthlyChart months={summary.months} year={year} masked={summary.masked} />
      </section>
      <section className="reports-page__section">
        <h2 className="reports-page__section-title">Les dates</h2>
        <ReportsTable
          dates={dates}
          bestId={summary.masked ? null : (summary.best?.eventId ?? null)}
        />
      </section>
    </>
  )
}
