/**
 * QUOI     — le prix du Pro et ce que la page de l'offre en dit.
 * POURQUOI — un seul endroit : un changement de prix ne touche que ce fichier, en même temps que
 *            Stripe. L'Éclaireur est annuel seulement depuis le 11/12/2026 (Uriel : les exposants
 *            saturent d'abonnements mensuels).
 * ATTENTION — ce montant DOIT être celui que Stripe facture (prix STRIPE_PRICE_YEARLY des
 *            fonctions serveur) : afficher un prix et en facturer un autre est le pire des bugs.
 *            Les anciens abonnements (9,99 €/mois, 99,90 €/an) courent encore : on n'en affiche
 *            jamais le montant, que seul Stripe connaît.
 */
import { formatEuros, formatPrice } from './money'

/** En centimes, par an. Le prix se pense TTC (Uriel, 11/12/2026) : la plupart des exposants, en
 *  franchise de TVA, paient le TTC. Stripe facture le HT, qui donne 49,00 € avec la TVA à 20 %. */
export const PRICE_YEARLY = { ht: 4083, ttc: 4900 } as const

export function proPriceLines(): { big: string; unit: string; note: string } {
  return {
    big: formatEuros(PRICE_YEARLY.ttc / 100),
    unit: 'TTC / an',
    note: `Soit ${formatPrice(PRICE_YEARLY.ht)} HT, en un seul paiement`,
  }
}

/** Le rythme d'un abonnement en cours, selon son intervalle Stripe (`year` ou `month`). */
export function subscriptionPrice(interval: string | null): string {
  return interval === 'year' ? 'Facturé chaque année' : 'Facturé chaque mois'
}
