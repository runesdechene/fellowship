/**
 * QUOI     — la frise des mois de l'accueil : « Tout » puis les douze mois qui viennent, en
 *            contrôle segmenté ; un cadenas sur les mois que l'horizon gratuit cache.
 * POURQUOI — maquette Explorer validée le 14/12/2026 : le mur d'affiches se lit mois par mois.
 * ATTENTION — le mois vit dans l'adresse (?mois=2027-03). Un mois cadenassé se choisit quand même :
 *            le mur est vide et l'encart Éclaireur dit ce qu'il cache.
 */
import { Lock } from 'lucide-react'
import { Segmented } from '@/components/ui/Segmented'
import { monthChips, type Horizon } from '@/lib/explorer'

const ALL = 'tout'

interface MonthStripProps {
  mois: string | null
  horizon: Horizon
  onChange: (mois: string | null) => void
}

export function MonthStrip({ mois, horizon, onChange }: MonthStripProps) {
  const options = [
    { value: ALL, label: 'Tout' },
    ...monthChips(new Date(), horizon).map((chip) => ({
      value: chip.value,
      label: chip.label,
      ...(chip.locked ? { Icon: Lock, iconAfter: true } : {}),
    })),
  ]
  return (
    <nav className="explorer__months" aria-label="Mois">
      <Segmented
        label="Mois"
        options={options}
        value={mois ?? ALL}
        onChange={(value) => {
          onChange(value === ALL ? null : value)
        }}
      />
    </nav>
  )
}
