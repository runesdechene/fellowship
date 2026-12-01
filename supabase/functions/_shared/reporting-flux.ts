// reporting-flux : rapprocher, vente par vente, ce qui a été vendu de ce qui a été versé. C'est le contrôle
// permanent des flux : un écart se montre et alerte, il ne bloque jamais la déclaration (Uriel, 01/12/2026).
// Fonctions pures, montants en centimes : reporting-flux.test.ts.
import { compteAuRecap, type JourRecap } from './reporting-ventes.ts'

export interface Vente {
  reference: string // « #1997 », « #1997 remboursement 1 », ou le code d'un paiement SumUp
  jour: string
  ttc: number // négatif : un remboursement
}

/** Un mouvement chez Shopify ou SumUp, rattaché à sa vente et au versement qui le porte. */
export interface Mouvement {
  type: 'encaissement' | 'remboursement' | 'autre'
  reference: string | null
  jour: string
  montant: number // brut
  frais: number
  verseLe: string | null // null : pas encore versé
}

export interface Pas {
  cle: 'vendu' | 'avant' | 'attente' | 'sans' | 'ecart' | 'encaisse' | 'remboursements' | 'frais' | 'autres' | 'verse'
  montant: number
}

export interface Ecart {
  message: string
  alerte: boolean // faux : un centime, montré sans déranger
}

const TOLERANCE = 1 // un centime ne déclenche pas d'alerte (Uriel, 01/12/2026)
const DELAI_ENCAISSEMENT = 10 // jours avant de s'inquiéter d'une vente sans encaissement

const somme = <T>(liste: T[], de: (x: T) => number) => liste.reduce((a, x) => a + de(x), 0)
const origine = (reference: string) => reference.replace(/ remboursement( \d+)?$/, '')
const euros = (c: number) => `${(Math.abs(c) / 100).toFixed(2).replace('.', ',')} €`

function parReference<T>(liste: T[], cle: (x: T) => string, montant: (x: T) => number): Map<string, number> {
  const totaux = new Map<string, number>()
  for (const x of liste) totaux.set(cle(x), (totaux.get(cle(x)) ?? 0) + montant(x))
  return totaux
}

// shortcut : une carte cadeau achetée s'encaisse sans être une vente déclarée : elle alertera. À écarter
// par sa commande la première fois que ça arrive.
export function rapprocher(source: string, mois: string, ventes: Vente[], mouvements: Mouvement[], aujourdhui: string) {
  const duMois = (m: Mouvement) => m.verseLe?.startsWith(mois) ?? false
  const encaissements = mouvements.filter((m) => m.type === 'encaissement')
  const recu = parReference(encaissements, (m) => m.reference ?? '', (m) => m.montant)
  const vendues = parReference(ventes.filter((v) => v.ttc > 0), (v) => v.reference, (v) => v.ttc)
  const ecarts: Ecart[] = []
  const limite = new Date(Date.parse(`${aujourdhui}T12:00:00Z`) - DELAI_ENCAISSEMENT * 86_400_000).toISOString().slice(0, 10)

  let sans = 0
  let ecart = 0
  for (const [reference, ttc] of vendues) {
    const encaisse = recu.get(reference)
    if (encaisse === undefined) {
      sans += ttc
      if (ventes.some((v) => v.reference === reference && v.jour <= limite)) {
        ecarts.push({ message: `${source}, ${reference} : ${euros(ttc)} vendus, aucun encaissement`, alerte: true })
      }
    } else if (encaisse !== ttc) {
      ecart += encaisse - ttc
      ecarts.push({
        message: `${source}, ${reference} : ${euros(ttc)} vendus, ${euros(encaisse)} encaissés`,
        alerte: Math.abs(encaisse - ttc) > TOLERANCE,
      })
    }
  }
  // Un encaissement du mois sans vente : une vente manque peut-être à la déclaration.
  for (const m of encaissements) {
    if (m.jour.startsWith(mois) && !vendues.has(m.reference ?? '')) {
      ecarts.push({ message: `${source}, ${m.reference ?? 'sans référence'} : ${euros(m.montant)} encaissés, aucune vente`, alerte: true })
    }
  }

  const rendus = parReference(ventes.filter((v) => v.ttc < 0), (v) => origine(v.reference), (v) => v.ttc)
  const rembourses = parReference(
    mouvements.filter((m) => m.type === 'remboursement'), (m) => origine(m.reference ?? ''), (m) => m.montant)
  for (const [reference, ttc] of rendus) {
    const montant = rembourses.get(reference) ?? 0
    if (Math.abs(montant - ttc) > TOLERANCE) {
      ecarts.push({
        message: `${source}, ${reference} : remboursement de ${euros(ttc)} dans les ventes, ${euros(montant)} dans les encaissements`,
        alerte: true,
      })
    }
  }

  const verses = mouvements.filter(duMois)
  const de = (type: Mouvement['type']) => somme(verses.filter((m) => m.type === type), (m) => m.montant)
  // Ce qui est versé ce mois sans être une vente du mois (le mois d'avant), et l'inverse (pas encore versé).
  const avant = somme(verses.filter((m) => m.type === 'encaissement' && !vendues.has(m.reference ?? '')), (m) => m.montant)
  const attente = somme(encaissements.filter((m) => !duMois(m) && vendues.has(m.reference ?? '')), (m) => m.montant)
  const encaisse = de('encaissement')
  const remboursements = de('remboursement')
  const frais = somme(verses, (m) => m.frais)
  const autres = de('autre')

  const etapes: [Pas['cle'], number, boolean][] = [
    ['vendu', somme([...vendues.values()], (v) => v), true],
    ['avant', avant, false],
    ['attente', -attente, false],
    ['sans', -sans, false],
    ['ecart', ecart, false],
    ['encaisse', encaisse, true],
    ['remboursements', remboursements, false],
    ['frais', -frais, false],
    ['autres', autres, false],
    ['verse', encaisse + remboursements + autres - frais, true],
  ]
  // Les totaux restent toujours ; une étape nulle ne dit rien.
  const pas: Pas[] = etapes.filter(([, montant, total]) => total || montant !== 0).map(([cle, montant]) => ({ cle, montant }))
  return { source, pas, ecarts }
}

type Source = 'shopify' | 'sumup'
const NOMS: Record<Source, string> = { shopify: 'Shopify', sumup: 'SumUp' }

/** La page Flux d'un mois : un pont par source, chaque jour en ventes et en versements nets, ce que le
 *  récap compte, et les journées encore bloquées. `debut` : le premier envoi réel, comme pour le récap. */
export function fluxDuMois(
  mois: string, journees: JourRecap[], mouvements: Partial<Record<Source, Mouvement[]>>, debut: string | null, aujourdhui: string,
) {
  const jours = new Map<string, { jour: string; ventes: Partial<Record<Source, number>>; versements: Partial<Record<Source, number>> }>()
  const ajouter = (jour: string, cote: 'ventes' | 'versements', source: Source, montant: number) => {
    const ligne = jours.get(jour) ?? { jour, ventes: {}, versements: {} }
    ligne[cote][source] = (ligne[cote][source] ?? 0) + montant
    jours.set(jour, ligne)
  }
  const sources = (Object.keys(mouvements) as Source[]).map((source) => {
    const ventes = journees.flatMap((j) => (j.detail[source]?.liste ?? []).map((v) => {
      const lue = v as { nom?: string; code?: string; ttc: number }
      return { reference: lue.nom ?? lue.code ?? '', ttc: lue.ttc, jour: j.jour }
    }))
    for (const v of ventes) ajouter(v.jour, 'ventes', source, v.ttc)
    for (const m of mouvements[source]!) {
      if (m.verseLe?.startsWith(mois)) ajouter(m.verseLe, 'versements', source, m.montant - m.frais)
    }
    // Un encaissement d'un jour pas encore lu (aujourd'hui) n'a pas encore sa vente : il ne manque rien.
    // shortcut : à la date d'expédition, une commande expédiée le mois suivant alerterait.
    const lus = new Set(journees.map((j) => j.jour))
    return rapprocher(NOMS[source], mois, ventes, mouvements[source]!.filter((m) => m.verseLe !== null || lus.has(m.jour)), aujourdhui)
  })
  const comptees = journees.filter((j) => compteAuRecap(j.statut, j.jour, debut)).flatMap((j) => j.lignes)
  const total = (categorie: string, champ: 'tax_exclusive_amount' | 'tax_total') =>
    somme(comptees.filter((l) => l.category_code === categorie), (l) => Math.round(Number(l[champ]) * 100))
  return {
    sources,
    jours: [...jours.values()].sort((a, b) => a.jour.localeCompare(b.jour)),
    compte: { ht: total('TLB1', 'tax_exclusive_amount'), tva: total('TLB1', 'tax_total'), hors: total('TNT1', 'tax_exclusive_amount') },
    bloquees: journees.filter((j) => ['a_verifier', 'en_attente', 'refusee', 'inconnue'].includes(j.statut)).length,
  }
}
