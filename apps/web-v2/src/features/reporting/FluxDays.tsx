/**
 * QUOI     — le mois jour par jour : les ventes au-dessus, les versements nets en dessous, à la même
 *            échelle, une couleur par source. Une barre touchée ou survolée dit son montant.
 * POURQUOI — le décalage entre une vente et son versement se voit (maquette Flux, version B).
 */
import { useState } from 'react'
import { HomeCard } from '@/features/admin-home/HomeCard'
import { formatPrice } from '@/lib/money'
import { SOURCE_NAMES } from '@/lib/reporting'
import type { Flux, Source } from '@/lib/reporting-flux'

const SOURCES: Source[] = ['shopify', 'sumup']
const SIDES = [
  { key: 'ventes', label: 'ventes', direction: -1, from: 160 },
  { key: 'versements', label: 'versements', direction: 1, from: 182 },
] as const
const HEIGHT = 130
const STEP = 29

/** Les barres d'un jour d'un côté de l'axe, empilées en s'en éloignant. */
function stack(day: Flux['jours'][number], side: (typeof SIDES)[number], scale: number) {
  let edge: number = side.from
  return SOURCES.flatMap((source) => {
    const amount = day[side.key][source] ?? 0
    if (amount === 0) return []
    const height = Math.max(2, Math.abs(amount) * scale)
    const y = side.direction < 0 ? edge - height : edge
    edge += side.direction * height
    return [{ source, side: side.key, label: side.label, amount, y, height }]
  })
}

export function FluxDays({ month, days }: { month: Date; days: Flux['jours'] }) {
  const [read, setRead] = useState('')
  const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  const prefix = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}`
  const byDay = new Map(days.map((day) => [day.jour, day]))
  // La plus haute pile du mois, des deux côtés, donne l'échelle.
  const tallest = Math.max(
    1,
    ...days.flatMap((day) =>
      SIDES.map(({ key }) =>
        SOURCES.reduce((sum, source) => sum + Math.abs(day[key][source] ?? 0), 0),
      ),
    ),
  )

  return (
    <HomeCard title="Le mois, jour par jour" hint="En haut les ventes, en bas les versements">
      <ul className="flux-days__legend" aria-label="Légende">
        {SOURCES.map((source) => (
          <li key={source}>
            <span className={`flux-days__key flux-days__key--${source}`} aria-hidden="true" />
            {SOURCE_NAMES[source]}
          </li>
        ))}
      </ul>
      <div className="flux-days__scroll">
        <svg
          className="flux-days"
          viewBox="0 0 912 320"
          role="group"
          aria-label="Ventes et versements par jour"
        >
          <line className="flux-days__axis" x1="8" x2="904" y1="160" y2="160" />
          <line className="flux-days__axis" x1="8" x2="904" y1="182" y2="182" />
          {Array.from({ length: count }, (_, index) => {
            const number = index + 1
            const day = byDay.get(`${prefix}-${String(number).padStart(2, '0')}`)
            const x = 10 + index * STEP
            const bars = day ? SIDES.flatMap((side) => stack(day, side, HEIGHT / tallest)) : []
            return (
              <g key={number}>
                <text x={x + 10} y="175" textAnchor="middle">
                  {number}
                </text>
                {bars.map((bar) => {
                  const text = `Le ${number}, ${bar.label} ${SOURCE_NAMES[bar.source]} : ${formatPrice(bar.amount)}`
                  return (
                    <rect
                      key={`${bar.side}-${bar.source}`}
                      className={`flux-days__bar flux-days__bar--${bar.source}${bar.amount < 0 ? ' is-minus' : ''}`}
                      x={x}
                      y={bar.y}
                      width="20"
                      height={bar.height}
                      rx="2"
                      tabIndex={0}
                      aria-label={text}
                      onPointerEnter={() => setRead(text)}
                      onFocus={() => setRead(text)}
                      onClick={() => setRead(text)}
                    />
                  )
                })}
              </g>
            )
          })}
        </svg>
      </div>
      <p className="flux-days__read" aria-live="polite">
        {read || 'Touche ou survole une barre pour lire son montant.'}
      </p>
    </HomeCard>
  )
}
