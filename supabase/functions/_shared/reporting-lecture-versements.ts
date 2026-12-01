// reporting-lecture-versements : lire chez Shopify et SumUp les versements d'un mois, et chaque
// mouvement qui les compose, sans rien modifier.
// Sans base ni Deno : le même code se rejoue sur un poste.
import { graphql, jetonShopify, jourDe } from './reporting-shopify.ts'
import type { Mouvement } from './reporting-flux.ts'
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

// On relit 45 jours avant le mois : ce qu'il verse a pu être vendu le mois d'avant.
function depuis(mois: string): string {
  return new Date(Date.parse(`${mois}-01T12:00:00Z`) - 45 * 86_400_000).toISOString().slice(0, 10)
}

const centimes = (montant: string | number) => Math.round(Number(montant) * 100)

/** Chaque mouvement de Shopify Payments depuis le mois d'avant, rattaché à sa commande et au jour de son versement. */
export async function mouvementsShopify(domaine: string, clientId: string, secret: string, mois: string): Promise<Mouvement[]> {
  const jeton = await jetonShopify(domaine, clientId, secret)
  const debut = depuis(mois)

  const versesLe = new Map<string, string>()
  let apres: string | null = null
  do {
    const reponse = await graphql(domaine, jeton, REQUETE_DATES, { apres, filtre: `issued_at:>=${debut}` })
    const page = reponse.shopifyPaymentsAccount?.payouts
    if (!page) return []
    for (const p of page.nodes as { id: string; issuedAt: string }[]) versesLe.set(p.id, jourDe(p.issuedAt))
    apres = page.pageInfo.hasNextPage ? page.pageInfo.endCursor : null
  } while (apres)

  const mouvements: Mouvement[] = []
  do {
    // Du plus récent au plus ancien : on s'arrête dès qu'on sort de la période.
    const reponse = await graphql(domaine, jeton, REQUETE_MOUVEMENTS, { apres })
    const page = reponse.shopifyPaymentsAccount.balanceTransactions
    let ancien = false
    for (const t of page.nodes as MouvementShopify[]) {
      const jour = jourDe(t.transactionDate)
      if (jour < debut) ancien = true
      if (ancien || t.test || t.type === 'TRANSFER') continue // TRANSFER : le versement lui-même
      mouvements.push({
        type: t.type === 'CHARGE' ? 'encaissement' : t.type === 'REFUND' ? 'remboursement' : 'autre',
        reference: t.associatedOrder?.name ?? null,
        jour,
        montant: centimes(t.amount.amount),
        frais: centimes(t.fee.amount),
        verseLe: versesLe.get(t.associatedPayout?.id ?? '') ?? null,
      })
    }
    apres = !ancien && page.pageInfo.hasNextPage ? page.pageInfo.endCursor : null
  } while (apres)
  return mouvements
}

/** Chaque ligne des versements SumUp depuis le mois d'avant, avec le jour de la vente qu'elle paie. */
export async function mouvementsSumup(cle: string, mois: string, aujourdhui: string): Promise<Mouvement[]> {
  const headers = { Authorization: `Bearer ${cle}` }
  const lire = async (url: string) => {
    const reponse = await fetch(url, { headers })
    if (!reponse.ok) throw new Error(`SumUp ${reponse.status}`)
    return reponse.json()
  }
  const debut = depuis(mois)

  // La ligne d'un versement ne porte pas la date de la vente : l'historique la donne.
  const ventes = new Map<string, { jour: string; montant: number }>()
  const historique = 'https://api.sumup.com/v0.1/me/transactions/history'
  let url: string | null = `${historique}?limit=100&order=ascending&oldest_time=${debut}T00:00:00Z`
  while (url) {
    const page: PageHistorique = await lire(url)
    for (const t of page.items) {
      if (t.type !== 'PAYMENT' || t.status !== 'SUCCESSFUL') continue
      ventes.set(t.transaction_code, { jour: jourDe(t.timestamp), montant: centimes(t.amount) })
    }
    const suite = page.links?.find((l) => l.rel === 'next')
    url = suite ? `${historique}?${suite.href}` : null
  }

  const code = (await lire('https://api.sumup.com/v0.1/me')).merchant_profile.merchant_code
  const lignes: { date: string; type: string; amount: number; fee: number; transaction_code?: string }[] =
    await lire(`https://api.sumup.com/v1.0/merchants/${code}/payouts?start_date=${debut}&end_date=${aujourdhui}&format=json&limit=9999`)
  const verses: Mouvement[] = lignes.map((l) => ({
    // shortcut : seules des lignes PAYOUT ont été vues (novembre 2026) ; une déduction se classe d'après son
    // type, et son signe est à vérifier à la première rencontrée.
    type: l.type === 'PAYOUT' ? 'encaissement' : l.type.includes('REFUND') ? 'remboursement' : 'autre',
    reference: l.transaction_code ?? null,
    jour: ventes.get(l.transaction_code ?? '')?.jour ?? l.date,
    montant: centimes(l.amount) + centimes(l.fee),
    frais: centimes(l.fee),
    verseLe: l.date,
  }))
  // Un paiement encore dans aucun versement est encaissé, pas encore versé.
  const payes = new Set(verses.map((m) => m.reference))
  const attente: Mouvement[] = [...ventes].filter(([reference]) => !payes.has(reference))
    .map(([reference, v]) => ({ type: 'encaissement', reference, jour: v.jour, montant: v.montant, frais: 0, verseLe: null }))
  return verses.concat(attente)
}

interface PageHistorique {
  items: { transaction_code: string; timestamp: string; type: string; status: string; amount: number }[]
  links?: { rel: string; href: string }[]
}

interface MouvementShopify {
  type: string
  test: boolean
  transactionDate: string
  amount: { amount: string }
  fee: { amount: string }
  associatedOrder: { name: string } | null
  associatedPayout: { id: string } | null
}

const REQUETE_DATES = `query ($apres: String, $filtre: String) {
  shopifyPaymentsAccount {
    payouts(first: 100, after: $apres, query: $filtre) { pageInfo { hasNextPage endCursor } nodes { id issuedAt } }
  }
}`

const REQUETE_MOUVEMENTS = `query ($apres: String) {
  shopifyPaymentsAccount {
    balanceTransactions(first: 100, after: $apres, sortKey: PROCESSED_AT, reverse: true) {
      pageInfo { hasNextPage endCursor }
      nodes { type test transactionDate amount { amount } fee { amount } associatedOrder { name } associatedPayout { id } }
    }
  }
}`

