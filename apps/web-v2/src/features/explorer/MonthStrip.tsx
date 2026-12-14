/**
 * QUOI     — la frise des mois de l'accueil : « Tout » puis les douze mois qui viennent, en
 *            contrôle segmenté ; chaque mois a son pictogramme de saison, un cadenas sur ceux que
 *            l'horizon gratuit cache. La pastille glisse jusqu'au mois choisi.
 * POURQUOI — maquette Explorer validée le 14/12/2026 : le mur d'affiches se lit mois par mois.
 *            Pictogrammes et glissement : Uriel, 14/12/2026.
 * ATTENTION — le mois vit dans l'adresse (?mois=2027-03). Un mois cadenassé se choisit quand même :
 *            le mur est vide et l'encart Éclaireur dit ce qu'il cache.
 */
import { useLayoutEffect, useRef } from 'react'
import {
  Cherry,
  CloudSnow,
  Flower,
  Flower2,
  Grape,
  Leaf,
  Lock,
  Snowflake,
  Sprout,
  Sun,
  TreePine,
  Wheat,
  Wind,
  type LucideIcon,
} from 'lucide-react'
import { Segmented } from '@/components/ui/Segmented'
import { monthChips, type Horizon } from '@/lib/explorer'

const ALL = 'tout'

/** De janvier à décembre. */
const SEASON: LucideIcon[] = [
  Snowflake,
  CloudSnow,
  Sprout,
  Flower2,
  Flower,
  Cherry,
  Sun,
  Wheat,
  Grape,
  Leaf,
  Wind,
  TreePine,
]

interface MonthStripProps {
  mois: string | null
  horizon: Horizon
  onChange: (mois: string | null) => void
}

export function MonthStrip({ mois, horizon, onChange }: MonthStripProps) {
  const nav = useRef<HTMLElement>(null)
  const value = mois ?? ALL

  // La pastille suit le bouton choisi : sa place et sa largeur, que le CSS anime.
  useLayoutEffect(() => {
    const strip = nav.current?.querySelector<HTMLElement>('.segmented')
    const on = strip?.querySelector<HTMLElement>('[aria-pressed="true"]')
    if (!strip || !on) return
    strip.style.setProperty('--pill-x', `${String(on.offsetLeft)}px`)
    strip.style.setProperty('--pill-w', `${String(on.offsetWidth)}px`)
    on.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' })
  }, [value])

  const options = [
    { value: ALL, label: 'Tout' },
    ...monthChips(new Date(), horizon).map((chip) => ({
      value: chip.value,
      label: chip.label,
      Icon: SEASON[Number(chip.value.slice(5, 7)) - 1],
      ...(chip.locked ? { IconAfter: Lock } : {}),
    })),
  ]
  return (
    <nav className="explorer__months" aria-label="Mois" ref={nav}>
      <Segmented
        label="Mois"
        options={options}
        value={value}
        onChange={(next) => {
          onChange(next === ALL ? null : next)
        }}
      />
    </nav>
  )
}
