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
