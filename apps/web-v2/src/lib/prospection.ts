/**
 * QUOI     — les règles de la page Prospection : qui attend une réponse, ce qui cloche dans une
 *            ligne du lot, la teinte d'un avatar, la phrase d'en-tête.
 * POURQUOI — la page du matin dit exactement quoi faire (Uriel, 11/12/2026) ; ces règles se testent
 *            sans l'écran.
 */
import type { Tone } from '@/components/ui/IconTile'

/** Les prospects dont le dernier message est une réponse reçue, du plus récent au plus ancien. */
export function awaitingReply<T extends { prospect_id: string; direction: string }>(
  newestFirst: readonly T[],
): T[] {
  const seen = new Set<string>()
  const waiting: T[] = []
  for (const message of newestFirst) {
    if (seen.has(message.prospect_id)) continue
    seen.add(message.prospect_id)
    if (message.direction === 'in') waiting.push(message)
  }
  return waiting
}

const GENERIC = /^(contact|info|infos|hello|bonjour|boutique|shop|atelier|commande|commandes)@/i

/** Ce qui mérite un regard avant l'envoi, ou null. */
export function lotFlag(email: string | null, name: string | null): string | null {
  if (!name?.trim()) return 'Sans prénom : « Bonjour, » tout court'
  if (email && GENERIC.test(email)) return 'Adresse générique : le prénom vient du site'
  return null
}

const TONES: readonly Tone[] = ['terre', 'prune', 'bleu', 'sauge', 'ocre']

/** La teinte d'un avatar sans photo : toujours la même pour le même nom. */
export function toneOf(text: string): Tone {
  let sum = 0
  for (const char of text) sum += char.codePointAt(0) ?? 0
  return TONES[sum % TONES.length] ?? 'gris'
}

/** « Trois choses ce matin, il en reste 2. » — ou que tout est fait. */
export function morningLine(left: number): string {
  if (left === 0) return 'Tout est fait pour aujourd’hui.'
  return `Trois choses ce matin, il en reste ${String(left)}. Compte un quart d’heure.`
}

/** Le nom court d'un modèle : « Premier contact - Démarchage… » se lit « Démarchage… ». */
export function templateLabel(name: string): string {
  return name.replace(/^Premier contact - /, '').trim()
}

/** Où en est un mail récent : il a eu une réponse, il est remis, ou l'adresse a échoué. */
export function recentState(
  delivery: string | null,
  etat: string | null,
): { label: string; tone: 'gris' | 'bleu' | 'brique' } {
  if (etat === 'a_repondu' || etat === 'compte') return { label: 'A répondu', tone: 'bleu' }
  if (delivery === 'rebond' || etat === 'echec')
    return { label: 'Adresse en échec', tone: 'brique' }
  return { label: delivery === 'delivre' ? 'Remis' : 'Envoyé', tone: 'gris' }
}

/** Les parts de la barre « Où on en est », dans l'ordre où un prospect les traverse. */
export const PROGRESS_PARTS = [
  { key: 'compte', one: 'compte créé', many: 'comptes créés' },
  { key: 'a_repondu', one: 'a répondu', many: 'ont répondu' },
  { key: 'envoye', one: 'mail de la semaine', many: 'mails de la semaine' },
  { key: 'a_relancer', one: 'à relancer', many: 'à relancer' },
  { key: 'jamais_repondu', one: 'n’a jamais répondu', many: 'n’ont jamais répondu' },
  { key: 'a_contacter', one: 'pas encore contacté', many: 'pas encore contactés' },
  {
    key: 'ecartes',
    one: 'sans adresse, désinscrit ou en échec',
    many: 'sans adresse, désinscrits ou en échec',
  },
] as const

export type ProgressKey = (typeof PROGRESS_PARTS)[number]['key']

/** Le compte de chaque part, et le reste à contacter en semaines de dix mails par jour ouvré. */
export function progressOf(rows: readonly { etat: string | null; envois: number | null }[]) {
  const counts = Object.fromEntries(PROGRESS_PARTS.map((p) => [p.key, 0])) as Record<
    ProgressKey,
    number
  >
  let contacted = 0
  for (const row of rows) {
    if ((row.envois ?? 0) > 0) contacted += 1
    const known = PROGRESS_PARTS.some((p) => p.key === row.etat)
    counts[known ? (row.etat as ProgressKey) : 'ecartes'] += 1
  }
  return {
    total: rows.length,
    contacted,
    counts,
    bounced: rows.filter((r) => r.etat === 'echec').length,
    weeksLeft: Math.ceil(counts.a_contacter / 50),
  }
}
