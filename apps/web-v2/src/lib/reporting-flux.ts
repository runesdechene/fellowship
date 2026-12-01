/**
 * QUOI     — la page Flux : la forme que rend `reporting-flux`, le libellé des étapes d'un pont, la
 *            place de chaque barre, et le titre de la page.
 * POURQUOI — l'écran ne recalcule aucun montant : il les place et les nomme. Testé seul.
 */
export type Source = 'shopify' | 'sumup'

export interface Step {
  cle: string
  montant: number // centimes
}

export interface Flux {
  sources: { source: string; pas: Step[]; ecarts: { message: string; alerte: boolean }[] }[]
  jours: {
    jour: string
    ventes: Partial<Record<Source, number>>
    versements: Partial<Record<Source, number>>
  }[]
  compte: { ht: number; tva: number; hors: number }
  bloquees: number
}

export const STEP_LABELS: Record<string, string> = {
  vendu: 'Vendu dans le mois',
  avant: 'Vendu avant, versé ce mois',
  attente: 'Vendu ce mois, pas encore versé',
  sans: 'Vendu sans encaissement',
  ecart: 'Écart entre vente et encaissement',
  encaisse: 'Ventes présentes dans les versements',
  remboursements: 'Remboursements',
  frais: 'Frais',
  autres: 'Autres mouvements',
  verse: 'Versements nets',
}

const TOTALS = new Set(['vendu', 'encaisse', 'verse'])

/** Chaque étape avec sa barre : un total part de zéro, un pas part du cumul (en % du plus grand). */
export function placeSteps(steps: Step[], max: number) {
  const percent = (value: number) => (max > 0 ? Math.max(0, (value / max) * 100) : 0)
  return steps.map((step, index) => {
    const total = TOTALS.has(step.cle)
    // Le cumul avant cette étape : le dernier total, puis les pas qui le suivent.
    let before = 0
    for (const previous of steps.slice(0, index)) {
      before = TOTALS.has(previous.cle) ? previous.montant : before + previous.montant
    }
    const from = total ? 0 : Math.min(before, before + step.montant)
    return { ...step, total, left: percent(from), width: percent(Math.abs(step.montant)) }
  })
}

/** Le titre : ce qui ne tombe pas juste d'abord. */
export function fluxHeadline(month: string, flux: Flux): string {
  const gaps = flux.sources.flatMap((source) => source.ecarts)
  const alerts = gaps.filter((gap) => gap.alerte).length
  const name = month.charAt(0).toUpperCase() + month.slice(1)
  if (alerts === 1) return 'Un écart attend ton regard.'
  if (alerts > 1) return `${alerts} écarts attendent ton regard.`
  if (flux.sources.every((source) => source.pas.every((step) => step.montant === 0))) {
    return `${name} : aucun flux à rapprocher.`
  }
  return gaps.length > 0 ? `${name} tombe juste, au centime près.` : `${name} tombe juste.`
}
