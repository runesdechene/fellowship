// reporting-ventes : de la liste des ventes d'un jour à la journée de reporting (lignes SuperPDP,
// détail par source, anomalies, statut). Fonctions pures, sans réseau : reporting-ventes.test.ts.
// Une vente est à un particulier tant que le client n'a pas demandé de facture pro (Uriel, 01/12/2026) :
// le bouton « Facturée à un pro » la sort alors du total. Un nom d'entreprise dans l'adresse n'y change rien.
// Un remboursement est une vente négative, le jour où il a lieu : un jour envoyé ne bouge plus.
// Règle : tout se vend à 20 %, prix TTC. La France et l'UE sous le seuil se déclarent à 20 % (TLB1), les exports
// à 0 % (TNT1). Au-delà du seuil UE, la journée se bloque : le régime change (OSS). Montants en centimes.

import { NOM_PAYS_STAND, TAUX_STAND } from './reporting-stands.ts'

export interface Commande {
  nom: string // « #1997 »
  lien: string // la commande dans l'admin Shopify
  pays: string | null // pays de livraison
  ttc: number
  tva: number // la TVA que Shopify a calculée : vérifiée, jamais déclarée telle quelle
  articles: number // un centime d'arrondi possible par article
  payee: boolean
  devise?: string // absent des journées écrites avant le contrôle
}

export interface Paiement {
  code: string
  ttc: number
  pays?: string // un stand à l'étranger ; absent : en France
  devise?: string
}

export interface Anomalie {
  message: string
  detail: string | null
  lien: string | null
}

export type Statut = 'en_attente' | 'a_verifier' | 'vide' | 'prete'

/** Les statuts qu'on peut recalculer : au-delà, la journée part ou est partie. */
export const REECRIVABLES: string[] = ['en_attente', 'a_verifier', 'vide', 'prete']

/** Ce qu'une source a donné ce jour-là ; null si elle n'a pas répondu. */
export interface Ventes {
  shopify?: Commande[] | null
  sumup?: Paiement[] | null
}

// Monaco est dans le territoire fiscal français ; les DOM ont leur propre code pays chez Shopify.
// Avant cette date, Shopify ne calculait pas la TVA : la sienne valait 0, celle déclarée est juste.
// shortcut : la date de Runes de Chêne, à passer en colonne à la deuxième enseigne.
const TVA_SHOPIFY_FIABLE_DEPUIS = '2026-11-10'
const FRANCE = new Set(['FR', 'MC'])
const UE = new Set(
  'AT BE BG HR CY CZ DK EE FI DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE'.split(' '),
)

/** Ce que devient une journée selon la réponse de SuperPDP : une réponse perdue la bloque (renvoyer
 *  doublerait) ; un jeton, un droit ou un débit refusé n'a rien traité, elle reste prête. */
export function statutApresEnvoi(http: number | null): 'envoyee' | 'refusee' | 'inconnue' | 'prete' {
  if (http === null || http === 408) return 'inconnue'
  if (http >= 200 && http < 300) return 'envoyee'
  if ([401, 403, 429].includes(http)) return 'prete'
  return http >= 400 && http < 500 ? 'refusee' : 'inconnue'
}

/** Le moment du premier paiement réussi d'une commande, ou null : rien n'a été encaissé. */
export function dateDePaiement(transactions: { kind: string; status: string; processedAt: string }[]): string | null {
  return transactions.filter((t) => t.status === 'SUCCESS' && ['SALE', 'CAPTURE'].includes(t.kind))
    .map((t) => t.processedAt).sort()[0] ?? null
}

/** D'où relire : le lendemain du dernier jour parti (à défaut, `parDefaut`), ou plus tôt s'il reste une
 *  journée ouverte avant. Sans cela, un jour bloqué ne serait plus jamais relu. */
export function premierJourARelire(plusAncienOuvert: string | null, dernierEnvoye: string | null, parDefaut: string): string {
  const suite = dernierEnvoye ? new Date(Date.parse(`${dernierEnvoye}T12:00:00Z`) + 86_400_000).toISOString().slice(0, 10) : parDefaut
  return plusAncienOuvert && plusAncienOuvert < suite ? plusAncienOuvert : suite
}

/** Réécrire ce jour ferait-il disparaître les ventes d'une source qu'on ne lit plus (coupée) ? */
export function perdraitUneSource(detail: Record<string, { ventes?: number } | null>, lues: string[]): boolean {
  return Object.entries(detail).some(([source, lue]) => (lue?.ventes ?? 0) > 0 && !lues.includes(source))
}

export interface Declaration {
  debut: string // AAAAMMJJ
  fin: string
  statut: string | null // le dernier événement : ppf:ereporting-ack, ppf:ereporting-rejected…
}

/** Une déclaration SuperPDP réduite à sa période et à son dernier événement. */
export function statutDeclaration(d: { start_period: string; end_period: string; events?: { status_code: string }[] }): Declaration {
  const chiffres = (date: string) => String(date).replace(/\D/g, '').slice(0, 8)
  return { debut: chiffres(d.start_period), fin: chiffres(d.end_period), statut: d.events?.at(-1)?.status_code ?? null }
}

/** Le dernier jour pour déposer la décade d'un jour, en réel normal mensuel (DGFiP, tableau 13). */
export function echeanceDe(jour: string): string {
  const [annee, mois, quantieme] = jour.split('-').map(Number)
  const date = quantieme <= 10
    ? new Date(Date.UTC(annee, mois - 1, 20))
    : quantieme <= 20 ? new Date(Date.UTC(annee, mois, 0)) : new Date(Date.UTC(annee, mois, 10))
  return date.toISOString().slice(0, 10)
}

/** L'e-mail du matin repart-il ? S'il a changé depuis le dernier envoi ; inchangé, seulement quand une
 *  échéance tombe dans deux jours au plus, ou est passée (Uriel, 10/11/2026 : plus de répétition). */
export function alerteARedire(texte: string, precedent: string | null, jours: { jour: string }[], aujourdhui: string): boolean {
  if (texte !== precedent) return true
  const limite = new Date(`${aujourdhui}T12:00:00Z`)
  limite.setUTCDate(limite.getUTCDate() + 2)
  return jours.some((j) => echeanceDe(j.jour) <= limite.toISOString().slice(0, 10))
}

const A_TRAITER: Record<string, string> = {
  a_verifier: 'à vérifier',
  refusee: 'refusée par SuperPDP',
  inconnue: 'réponse de SuperPDP perdue',
  en_attente: 'une source n’a pas répondu',
}

/** L'e-mail du matin, ou null s'il n'y a rien à voir. */
export function messageAlerte(
  jours: { jour: string; statut: string }[],
  muettes: string[],
  rejetees: Declaration[],
  rappelEcheance: boolean,
  ecarts: string[] = [], // le rapprochement entre ventes et versements (reporting-flux)
) {
  if (jours.length === 0 && muettes.length === 0 && rejetees.length === 0 && ecarts.length === 0) return null
  const lignes = [
    ...rejetees.map((d) => `- Déclaration du ${dateFr(d.debut)} au ${dateFr(d.fin)} : rejetée par l'administration.`),
    ...muettes.map((source) => `- ${source} n'a pas répondu ce matin.`),
    ...jours.map(({ jour, statut }) =>
      `- ${dateFr(jour)} : ${A_TRAITER[statut] ?? statut}${rappelEcheance ? ` (à déposer avant le ${dateFr(echeanceDe(jour))})` : ''}.`),
    ...ecarts.map((ecart) => `- ${ecart}.`),
  ]
  const sujet = lignes.length === 1 ? 'Une chose à regarder' : `${lignes.length} choses à regarder`
  return { sujet: `Fellowship E-Reporting : ${sujet}`, texte: `${lignes.join('\n')}\n\nhttps://flw.sh/reporting` }
}

/** Une journée entre-t-elle dans les totaux du mois ? Partie, ou vide (rien à déclarer) ; avant le
 *  premier envoi réel, vérifiée suffit. */
export function compteAuRecap(statut: string, jour: string, debut: string | null): boolean {
  return statut === 'envoyee' || statut === 'vide' || ((!debut || jour < debut) && statut === 'prete')
}

export interface JourRecap {
  jour: string
  statut: string
  lignes: { category_code: string; tax_exclusive_amount: string; tax_total: string }[]
  detail: Record<string, { liste: { nom?: string; code?: string; facturee?: boolean }[] } | null>
}

const MOIS = 'janvier février mars avril mai juin juillet août septembre octobre novembre décembre'.split(' ')

/** « 2026-11 » → « novembre 2026 ». */
export function nomDuMois(mois: string): string {
  const [annee, m] = mois.split('-').map(Number)
  return `${MOIS[m - 1]} ${annee}`
}

export interface Releve {
  source: string // « Shopify », « SumUp »
  nombre: number // de versements
  net: number // en centimes
}

export interface HorsTva {
  pays: string // le code du pays de livraison, ou du stand
  montant: number // en centimes, remboursements déduits
}

/** Les ventes sans TVA française, pays par pays, du plus gros au plus petit : les livraisons hors de
 *  l'Union (outre-mer compris) et les stands à l'étranger, comme les compte la déclaration. */
export function horsTvaParPays(jours: { detail: Record<string, { liste: unknown[] } | null> }[]): HorsTva[] {
  const totaux = new Map<string, number>()
  for (const [source, lue] of jours.flatMap((j) => Object.entries(j.detail))) {
    for (const v of (lue?.liste ?? []) as { pays?: string | null; ttc: number; facturee?: boolean }[]) {
      if (v.facturee || !v.pays || (source === 'shopify' && zoneDe(v.pays) !== 'hors_ue')) continue
      const montant = source === 'sumup' ? htStand(v.ttc, v.pays) : v.ttc
      totaux.set(v.pays, (totaux.get(v.pays) ?? 0) + montant)
    }
  }
  return [...totaux].map(([pays, montant]) => ({ pays, montant })).sort((a, b) => b.montant - a.montant)
}

function nomDuPays(code: string): string {
  if (code === 'FR-OUTRE-MER') return 'Outre-mer' // un code postal d'outre-mer saisi avec « France »
  return `${new Intl.DisplayNames(['fr'], { type: 'region' }).of(code)} (${code})`
}

function lignesHorsTva(horsTva: HorsTva[] | null, mois: { nom: string; de: string }, montant: (centimes: number) => string): string[] {
  if (horsTva === null) return ['', `Ventes sans TVA française ${mois.de} : mois lu en partie, à compléter.`]
  if (horsTva.length === 0) return []
  return [
    '',
    `Ventes sans TVA française ${mois.de}, remboursements déduits :`,
    ...horsTva.map((h) => `- ${nomDuPays(h.pays)} : ${montant(h.montant)} €`),
    `Total sans TVA française, ${mois.nom} : ${montant(horsTva.reduce((a, h) => a + h.montant, 0))} €`,
  ]
}

/** Un stand à l'étranger relève de la TVA du pays : on n'en retient que le HT (DGFiP 3.2). */
function htStand(ttc: number, pays: string): number {
  return Math.round(ttc / (1 + TAUX_STAND[pays] / 100))
}

/** L'e-mail du mois à l'expert-comptable : il ne traite pas les ventes, il recoupe les virements reçus
 *  en banque avec les exports de versements joints (Uriel, 01/12/2026). */
export function messageVersements(
  mois: string, releves: Releve[], note: string | null = null, intro: string | null = null,
  horsTva: HorsTva[] | null = [], // null : le mois n'est pas lu en entier
  conclusion: string | null = null,
) {
  const nomMois = nomDuMois(mois)
  const deMois = /^[aeiou]/.test(nomMois) ? `d’${nomMois}` : `de ${nomMois}` // d’octobre, de novembre
  const montant = (centimes: number) => (centimes / 100).toLocaleString('fr-FR', { minimumFractionDigits: 2 })
  const texte = [
    // L'intro de l'enseigne, la même chaque mois : la phrase qui nomme le mois reste calculée.
    intro ?? 'Bonjour,',
    `Voici en pièces jointes les exports des versements ${deMois} :`,
    ...releves.map((r) => `- ${r.source} : ${r.nombre} versement${r.nombre > 1 ? 's' : ''}, ${montant(r.net)} € net${r.nombre > 1 ? 's' : ''}`),
    // La précision du mois, écrite à la main sur la page Récap.
    ...(note ? ['', note] : []),
    ...lignesHorsTva(horsTva, { nom: nomMois, de: deMois }, montant),
    '',
    'Les dates sont celles des versements. Leur arrivée en banque peut suivre de quelques jours.',
    // La conclusion de l'enseigne, la même chaque mois, comme son introduction.
    ...(conclusion ? ['', conclusion] : []),
  ]
  // shortcut : le nom de Runes de Chêne, à lire sur l'enseigne à la deuxième.
  return {
    sujet: `Runes de Chêne : versements ${releves.map((r) => r.source).join(' et ')} ${deMois}`,
    texte: texte.join('\n'),
  }
}

/** Le récap automatique d'un mois part-il aujourd'hui ? Dès le 11 du mois suivant, tant qu'aucun envoi
 *  n'a couvert ce mois : un 11 raté se rattrape, un récap envoyé à la main ne repart pas.
 *  `dernierEnvoye` : le premier jour du dernier mois parti. */
export function recapAEnvoyer(mois: string, aujourdhui: string, dernierEnvoye: string | null): boolean {
  const [annee, m] = mois.split('-').map(Number)
  const depuis = new Date(Date.UTC(annee, m, 11)).toISOString().slice(0, 10)
  return aujourdhui >= depuis && (dernierEnvoye ?? '') < `${mois}-01`
}

function dateFr(date: string): string {
  const c = date.replace(/\D/g, '')
  return `${c.slice(6, 8)}/${c.slice(4, 6)}/${c.slice(0, 4)}`
}

/** Identifie une vente facturée à un pro : commande Shopify ou paiement SumUp. */
export function cleVente(source: string, reference: string): string {
  return `${source}:${reference}`
}

/** Le pays fiscal d'une adresse : un code postal d'outre-mer saisi avec « France » n'est pas la France. */
export function paysEffectif(pays: string | null, codePostal: string | null | undefined): string | null {
  // 980 : Monaco, fiscalement en France.
  return pays === 'FR' && /^(97|98[4-9])/.test(codePostal ?? '') ? 'FR-OUTRE-MER' : pays
}

/** Le seuil des ventes à distance dans l'UE, en centimes HT, sur l'année ou la précédente (art. 258 A du CGI). */
export const SEUIL_UE = 1_000_000

export function zoneDe(pays: string): 'france' | 'ue' | 'hors_ue' {
  if (FRANCE.has(pays)) return 'france'
  return UE.has(pays) ? 'ue' : 'hors_ue'
}

/** Le montant d'une commande sans ses cartes cadeaux : un bon à usage multiple se déclare quand il sert,
 *  pas quand il se vend (art. 256 ter du CGI). La commande payée avec la carte garde, elle, son plein total. */
export function horsCartesCadeaux(ttc: number, lignes: { carteCadeau: boolean; ttc: number }[]): number {
  return ttc - lignes.filter((l) => l.carteCadeau).reduce((somme, l) => somme + l.ttc, 0)
}

/** La TVA contenue dans un prix TTC à 20 %. */
export function tvaDe(ttc: number): number {
  return Math.round(ttc / 6)
}

/** Ce qui empêche de déclarer une commande les yeux fermés. */
export function verifierCommande(c: Commande, controlerTva = true, seuilUeDepasse = false): Anomalie[] {
  const anomalie = (message: string, detail: string | null = null) => ({ message, detail, lien: c.lien })
  const anomalies: Anomalie[] = []
  if (!c.payee) anomalies.push(anomalie(`${c.nom} n'est pas payée`))
  if (c.devise && c.devise !== 'EUR') anomalies.push(anomalie(`${c.nom} : montant en ${c.devise}`, 'Seuls les montants en euros se déclarent tels quels.'))
  if (!c.pays) return c.ttc === 0 ? anomalies : [...anomalies, anomalie(`${c.nom} n'a ni adresse de livraison ni de facturation`)]

  const zone = zoneDe(c.pays)
  if (zone === 'ue') {
    if (seuilUeDepasse) anomalies.push(anomalie(`${c.nom} part en ${c.pays}`, 'Seuil de 10 000 € dépassé : la TVA du pays du client s’applique (OSS).'))
  } else if (zone === 'hors_ue') {
    if (c.tva > 0) anomalies.push(anomalie(`${c.nom} part en ${c.pays}`, `Shopify a compté ${euros(c.tva)} de TVA sur un export.`))
  } else if (controlerTva && Math.abs(c.tva - tvaDe(c.ttc)) > c.articles) {
    anomalies.push(anomalie(`${c.nom} : TVA de ${euros(c.tva)} au lieu de ${euros(tvaDe(c.ttc))}`,
      'Un produit a sans doute « Facturer la taxe » décoché dans Shopify.'))
  }
  return anomalies
}

/** La journée telle qu'elle s'écrit en base. */
export function journee(jour: string, ventes: Ventes, facturees: ReadonlySet<string> = new Set(), seuilUeDepasse = false) {
  // Une vente facturée à un pro relève de la facture électronique : ni total B2C, ni anomalie. Son
  // remboursement la suit, sinon il se déduirait d'un total où elle n'est pas.
  const facturee = (source: string, reference: string) =>
    facturees.has(cleVente(source, reference)) || facturees.has(cleVente(source, reference.replace(/ remboursement( \d+)?$/, '')))
  const commandes = (ventes.shopify ?? []).filter((c) => !facturee('shopify', c.nom))
  const paiements = (ventes.sumup ?? []).filter((p) => !facturee('sumup', p.code))
  const anomalies = [
    ...commandes.flatMap((c) => verifierCommande(c, jour >= TVA_SHOPIFY_FIABLE_DEPUIS, seuilUeDepasse)),
    ...paiements.filter((p) => p.devise && p.devise !== 'EUR')
      .map((p) => ({ message: `${p.code} : montant en ${p.devise}`, detail: 'Seuls les montants en euros se déclarent tels quels.', lien: null })),
    ...enDouble([...commandes.map((c) => c.nom), ...paiements.map((p) => p.code)])
      .map((reference) => ({ message: `${reference} apparaît deux fois`, detail: 'Deux ventes ou deux remboursements portent le même nom : vérifie le montant.', lien: null })),
  ]

  // TVA calculée sur le total du jour (conception) : c'est ce qui part à SuperPDP.
  const enFrance = [
    ...commandes.filter((c) => c.pays && zoneDe(c.pays) !== 'hors_ue').map((c) => c.ttc),
    ...paiements.filter((p) => !p.pays).map((p) => p.ttc),
  ]
  const ttc = enFrance.reduce((a, b) => a + b, 0)
  const tva = tvaDe(ttc)
  const exports = commandes.filter((c) => c.pays && zoneDe(c.pays) === 'hors_ue').reduce((a, c) => a + c.ttc, 0)
  // Un stand à l'étranger relève de la TVA du pays : on n'en déclare que le HT, à 0 % (DGFiP 3.2).
  const stands = paiements.filter((p) => p.pays).reduce((a, p) => a + htStand(p.ttc, p.pays!), 0)
  for (const pays of new Set(paiements.flatMap((p) => p.pays ?? []))) {
    anomalies.push({ message: `Stand en ${NOM_PAYS_STAND[pays]}`, detail: 'Ces ventes SumUp sortent de la TVA française : confirme le lieu.', lien: null })
  }
  const lignes = [
    ...(ttc === 0 ? [] : [ligneSuperPdp(jour, 'TLB1', '20.00', ttc - tva, tva)]),
    ...(exports + stands === 0 ? [] : [ligneSuperPdp(jour, 'TNT1', '0.00', exports + stands, 0)]),
  ]

  // Les ventes sont gardées : l'écran les liste, et un marquage recalcule sans relire les sources.
  const detail = Object.fromEntries(
    Object.entries(ventes).map(([source, liste]) => [source, liste
      ? {
        ttc: total(liste),
        ventes: liste.length,
        liste: (liste as (Commande | Paiement)[]).map((v) => ({ ...v, facturee: facturee(source, referenceDe(v)) })),
      }
      : null]),
  )
  const muette = Object.values(ventes).some((liste) => liste === null)
  const statut: Statut = muette ? 'en_attente' : anomalies.length ? 'a_verifier' : lignes.length === 0 ? 'vide' : 'prete'
  return { jour, statut, lignes, detail, anomalies }
}

/** Les ventes d'une journée déjà écrite, telles que `journee` les a gardées. */
export function ventesDuDetail(detail: Record<string, { liste: (Commande & Paiement)[] } | null>): Ventes {
  return Object.fromEntries(Object.entries(detail).map(([source, lue]) => [source, lue ? lue.liste : null]))
}

function enDouble(references: string[]): string[] {
  return [...new Set(references.filter((r, i) => references.indexOf(r) !== i))]
}

function referenceDe(vente: Commande | Paiement): string {
  return 'nom' in vente ? vente.nom : vente.code
}

function ligneSuperPdp(jour: string, categorie: 'TLB1' | 'TNT1', taux: string, ht: number, tva: number) {
  return {
    date: jour,
    currency: 'EUR',
    category_code: categorie, // TLB1 : biens soumis à la TVA ; TNT1 : non soumis en France
    role_code: 'SE', // on est le vendeur
    tax_exclusive_amount: decimal(ht),
    tax_total: decimal(tva),
    tax_subtotals: [{ tax_percent: taux, taxable_amount: decimal(ht), tax_total: decimal(tva) }],
  }
}

function total(liste: { ttc: number }[]): number {
  return liste.reduce((a, v) => a + v.ttc, 0)
}

function decimal(centimes: number): string {
  return (centimes / 100).toFixed(2)
}

function euros(centimes: number): string {
  return `${decimal(centimes).replace('.', ',')} €`
}
