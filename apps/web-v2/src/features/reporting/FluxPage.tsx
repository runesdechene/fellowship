/**
 * QUOI     — la page Flux (`/reporting/flux?mois=`) : si le mois tombe juste, le pont de chaque source,
 *            ce que le récap compte, le mois jour par jour et les contrôles permanents.
 * POURQUOI — maquette « Flux du reporting », version B, validée le 01/12/2026. Un écart se montre et
 *            alerte, il ne bloque jamais la déclaration.
 */
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { HomeCard } from '@/features/admin-home/HomeCard'
import { formatMonthLabel, monthKey, monthName } from '@/lib/dates'
import { formatPrice } from '@/lib/money'
import { parseMonthKey } from '@/lib/reporting'
import { fluxHeadline } from '@/lib/reporting-flux'
import { FluxBridge } from './FluxBridge'
import { FluxChecks } from './FluxChecks'
import { FluxDays } from './FluxDays'
import { FluxMissing } from './FluxMissing'
import { useFlux } from './useFlux'

export function FluxPage({ entityId }: { entityId: string }) {
  const [search] = useSearchParams()
  const today = new Date()
  const thisMonth = new Date(today.getFullYear(), today.getMonth(), 1)
  const month = parseMonthKey(search.get('mois')) ?? thisMonth
  const { flux, error } = useFlux(entityId, monthKey(month))
  const previous = new Date(month.getFullYear(), month.getMonth() - 1, 1)
  const next = new Date(month.getFullYear(), month.getMonth() + 1, 1)
  const max = Math.max(0, ...(flux?.sources.flatMap((s) => s.pas.map((p) => p.montant)) ?? []))

  return (
    <div className="admin-page reporting">
      <header className="reporting__head">
        <div className="admin-home__head">
          <h1 className="admin-home__title">
            {flux ? fluxHeadline(monthName(month), flux) : `Les flux : ${monthName(month)}`}
          </h1>
          <p className="admin-page__lede">
            Ce qui est vendu, rapproché vente par vente de ce qui est versé.
          </p>
        </div>
        <nav className="reporting-recap__months" aria-label="Mois">
          <Link className="reporting__month-link" to={`?mois=${monthKey(previous)}`}>
            <ChevronLeft size={16} strokeWidth={2} aria-hidden="true" />
            {formatMonthLabel(previous)}
          </Link>
          {next <= thisMonth && (
            <Link className="reporting__month-link" to={`?mois=${monthKey(next)}`}>
              {formatMonthLabel(next)}
              <ChevronRight size={16} strokeWidth={2} aria-hidden="true" />
            </Link>
          )}
        </nav>
      </header>
      {error && <p className="admin-page__error">{error}</p>}
      {!flux && !error && <p className="admin-page__lede">Lecture de Shopify et de SumUp…</p>}

      {flux && (
        <>
          {flux.sources.map((source) => (
            <FluxBridge key={source.source} source={source} max={max} />
          ))}
          <HomeCard title="Ce que le récap compte">
            <dl className="flux-count">
              <div>
                <dt>HT à 20 %</dt>
                <dd>{formatPrice(flux.compte.ht)}</dd>
              </div>
              <div>
                <dt>TVA</dt>
                <dd>{formatPrice(flux.compte.tva)}</dd>
              </div>
              <div>
                <dt>Hors TVA française</dt>
                <dd>{formatPrice(flux.compte.hors)}</dd>
              </div>
            </dl>
          </HomeCard>
          <FluxDays month={month} days={flux.jours} />
          <FluxChecks flux={flux} />
          <FluxMissing />
        </>
      )}
    </div>
  )
}
