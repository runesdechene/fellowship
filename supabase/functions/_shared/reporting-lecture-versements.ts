// reporting-lecture-versements : lire chez Shopify et SumUp les versements d'un mois, sans rien modifier.
// Sans base ni Deno : le même code se rejoue sur un poste.
import { graphql, jetonShopify, jourDe } from './reporting-shopify.ts'
import type { LigneSumup, VersementShopify } from './reporting-versements.ts'

/** « 2026-11 » → « 2026-12 ». */
export function moisSuivant(mois: string): string {
  const d = new Date(`${mois}-01T12:00:00Z`)
  d.setUTCMonth(d.getUTCMonth() + 1)
  return d.toISOString().slice(0, 7)
}

const REQUETE_VERSEMENTS = `query ($apres: String, $filtre: String) {
  shopifyPaymentsAccount {
    payouts(first: 100, after: $apres, query: $filtre) {
      pageInfo { hasNextPage endCursor }
      nodes {
        issuedAt status externalTraceId net { amount currencyCode }
        summary {
          chargesGross { amount } chargesFee { amount } refundsFeeGross { amount } refundsFee { amount }
          adjustmentsGross { amount } adjustmentsFee { amount } advanceGross { amount } advanceFees { amount }
          reservedFundsGross { amount } reservedFundsFee { amount } retriedPayoutsGross { amount } retriedPayoutsFee { amount }
        }
      }
    }
  }
}`

export async function versementsShopify(domaine: string, clientId: string, secret: string, mois: string): Promise<VersementShopify[]> {
  const jeton = await jetonShopify(domaine, clientId, secret)
  const cents = (m: { amount: string }) => Math.round(Number(m.amount) * 100)
  const versements: VersementShopify[] = []
  let apres: string | null = null
  do {
    // Un jour de marge de chaque côté : le tri au jour de Paris se fait ici.
    const reponse = await graphql(domaine, jeton, REQUETE_VERSEMENTS, {
      apres, filtre: `issued_at:>=${veille(`${mois}-01`)} issued_at:<=${moisSuivant(mois)}-01`,
    })
    const page = reponse.shopifyPaymentsAccount?.payouts
    if (!page) break // pas de Shopify Payments : pas de versement
    // Deux versements le même jour : l'heure les ordonne, comme dans l'export (le tri par jour, ensuite, est stable).
    const parHeure = (page.nodes as PayoutShopify[]).toSorted((a, b) => b.issuedAt.localeCompare(a.issuedAt))
    for (const p of parHeure) {
      const date = jourDe(p.issuedAt)
      if (date.slice(0, 7) !== mois) continue
      const s = p.summary
      versements.push({
        date, statut: p.status, devise: p.net.currencyCode, reference: p.externalTraceId,
        encaisse: cents(s.chargesGross), rembourse: cents(s.refundsFeeGross), ajustements: cents(s.adjustmentsGross),
        avances: cents(s.advanceGross), reserve: cents(s.reservedFundsGross), relance: cents(s.retriedPayoutsGross),
        frais: [s.chargesFee, s.refundsFee, s.adjustmentsFee, s.advanceFees, s.reservedFundsFee, s.retriedPayoutsFee].reduce((a, m) => a + cents(m), 0),
        net: cents(p.net),
      })
    }
    apres = page.pageInfo.hasNextPage ? page.pageInfo.endCursor : null
  } while (apres)
  return versements
}

export async function versementsSumup(cle: string, mois: string): Promise<LigneSumup[]> {
  const headers = { Authorization: `Bearer ${cle}` }
  const moi = await fetch('https://api.sumup.com/v0.1/me', { headers })
  if (!moi.ok) throw new Error(`SumUp compte ${moi.status}`)
  const code = (await moi.json()).merchant_profile.merchant_code
  const fin = veille(`${moisSuivant(mois)}-01`)
  const reponse = await fetch(`https://api.sumup.com/v1.0/merchants/${code}/payouts?start_date=${mois}-01&end_date=${fin}&format=json`, { headers })
  if (!reponse.ok) throw new Error(`SumUp versements ${reponse.status}`)
  return (await reponse.json() as LigneSumup[]).map(({ date, reference, amount, fee }) => ({ date, reference: reference ?? '', amount, fee }))
}

function veille(jour: string): string {
  const d = new Date(`${jour}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() - 1)
  return d.toISOString().slice(0, 10)
}

type Argent = { amount: string }
interface PayoutShopify {
  issuedAt: string
  status: string
  externalTraceId: string | null
  net: { amount: string; currencyCode: string }
  summary: Record<'chargesGross' | 'chargesFee' | 'refundsFeeGross' | 'refundsFee' | 'adjustmentsGross' | 'adjustmentsFee'
    | 'advanceGross' | 'advanceFees' | 'reservedFundsGross' | 'reservedFundsFee' | 'retriedPayoutsGross' | 'retriedPayoutsFee', Argent>
}
