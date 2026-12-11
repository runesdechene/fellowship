/**
 * QUOI     — les prix des deux formules payantes, Éclaireur et Conquérant, et ce que la page de
 *            l'offre en dit, hors taxes ou TTC.
 * POURQUOI — un seul endroit : un changement de prix ne touche que ce fichier, en même temps que
 *            Stripe. Annuel seulement depuis le 11/12/2026 (Uriel : les exposants saturent
 *            d'abonnements mensuels). Prix TTC d'office (Uriel, 11/12/2026), ramenés au mois ;
 *            l'annuel facturé s'écrit dessous.
 * ATTENTION — ces montants DOIVENT être ceux que Stripe facture (STRIPE_PRICE_ECLAIREUR et
 *            STRIPE_PRICE_CONQUERANT, saisis TTC, taxes incluses) : afficher un prix et en facturer
 *            un autre est le pire des bugs. Les anciens abonnements (9,99 €/mois, 99,90 €/an)
 *            courent encore : on n'en affiche jamais le montant, que seul Stripe connaît.
 */
import { formatEuros, formatPrice } from './money'

export type Formule = 'eclaireur' | 'conquerant'
export type Tax = 'HT' | 'TTC'

/** En centimes, par an : 12 fois 4,90 € et 9,90 € TTC, soit 49 € et 99 € HT pile. Conquérant : prix de lancement, garanti tant qu'on reste abonné. */
export const PRICES: Record<Formule, Record<Tax, number>> = {
  eclaireur: { HT: 4900, TTC: 5880 },
  conquerant: { HT: 9900, TTC: 11880 },
}

/** « 49 € » pour un compte rond, « 58,80 € » sinon. */
function amount(cents: number): string {
  return cents % 100 === 0 ? formatEuros(cents / 100) : formatPrice(cents)
}

export function priceLines(
  formule: Formule,
  tax: Tax,
): { big: string; unit: string; note: string } {
  const yearly = PRICES[formule][tax]
  return {
    big: formatPrice(Math.round(yearly / 12)),
    unit: `${tax} / mois`,
    note: `Facturé ${amount(yearly)} ${tax} par an`,
  }
}

/** TTC d'office (Uriel, 11/12/2026) ; `?prix=ht` affiche les prix hors taxes. */
export function taxFrom(raw: string | null): Tax {
  return raw === 'ht' ? 'HT' : 'TTC'
}

/** Le rythme d'un abonnement en cours, selon son intervalle Stripe (`year` ou `month`). */
export function subscriptionPrice(interval: string | null): string {
  return interval === 'year' ? 'Facturé chaque année' : 'Facturé chaque mois'
}
