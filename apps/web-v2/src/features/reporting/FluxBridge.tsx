/**
 * QUOI     — le pont d'une source, de la vente au versement : une ligne par étape, sa barre à l'échelle
 *            de la plus grande vente des deux sources. Un pas qui retire se dessine en contour.
 * POURQUOI — voir d'où vient l'écart entre ce qui est vendu et ce qui arrive (maquette Flux, 01/12/2026).
 */
import type { CSSProperties } from 'react'
import { HomeCard } from '@/features/admin-home/HomeCard'
import { formatPrice } from '@/lib/money'
import { type Flux, placeSteps, STEP_LABELS } from '@/lib/reporting-flux'

type FluxSource = Flux['sources'][number]

function chipOf(gaps: FluxSource['ecarts']) {
  const alerts = gaps.filter((gap) => gap.alerte).length
  if (alerts === 0) return { label: 'Rapproché', tone: 'validated' }
  return { label: alerts === 1 ? 'Un écart' : `${alerts} écarts`, tone: 'rejected' }
}

export function FluxBridge({ source, max }: { source: FluxSource; max: number }) {
  const chip = chipOf(source.ecarts)
  return (
    <HomeCard
      title={`${source.source}, de la vente au versement`}
      className={`flux-bridge flux-bridge--${source.source.toLowerCase()}`}
    >
      <span className={`reporting-chip reporting-chip--${chip.tone}`}>{chip.label}</span>
      <dl className="flux-bridge__steps">
        {placeSteps(source.pas, max).map((step) => (
          <div
            key={step.cle}
            className={['flux-step', step.total && 'is-total', step.cle === 'ecart' && 'is-gap']
              .filter(Boolean)
              .join(' ')}
          >
            <dt>{STEP_LABELS[step.cle] ?? step.cle}</dt>
            <dd className="flux-step__track" aria-hidden="true">
              <span
                className={step.montant < 0 ? 'flux-step__bar is-minus' : 'flux-step__bar'}
                style={
                  {
                    '--step-left': `${step.left}%`,
                    '--step-width': `${step.width}%`,
                  } as CSSProperties
                }
              />
            </dd>
            <dd className="flux-step__amount">
              {!step.total && step.montant > 0 ? '+' : ''}
              {formatPrice(step.montant)}
            </dd>
          </div>
        ))}
      </dl>
    </HomeCard>
  )
}
