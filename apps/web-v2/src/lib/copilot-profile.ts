/**
 * QUOI     — le profil qu'écrit chaque matin la routine IA (table copilot_profiles) : les catégories
 *            qu'un compte aime et celles qu'il écarte ; et ce qu'en fait Lowe sur ses idées.
 * POURQUOI — Uriel, 21/12/2026 : Lowe sera une IA ; en attendant, une routine sur son PC écrit les
 *            profils, et l'app s'en sert pour trier. Sans profil, ou s'il date, rien ne change.
 * ATTENTION — le profil ne touche qu'aux idées (« Et celui-là ? », « Nouveau sur Fellowship ») :
 *            une tâche (payer, candidater) ne se cache jamais derrière un goût.
 */
import type { Note } from './copilot'
import { addDays } from './dates'

export interface CopilotProfile {
  likes: string[]
  avoids: string[]
}

/** Au-delà, la routine ne tourne plus : Lowe retombe sur ses règles. */
const FRESH_DAYS = 7

const words = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : []

export function readProfile(raw: unknown, updatedAt: string, now: Date): CopilotProfile | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return null
  if (new Date(updatedAt) < addDays(now, -FRESH_DAYS)) return null
  const profile = raw as Record<string, unknown>
  return { likes: words(profile.likes), avoids: words(profile.avoids) }
}

/** Les idées écartées par le profil partent ; les autres passent par ordre de goût. */
export function withProfile(notes: Note[], profile: CopilotProfile | null): Note[] {
  if (!profile) return notes
  const count = (note: Note, tags: string[]) =>
    (note.event?.tags ?? []).filter((tag) => tags.includes(tag)).length
  const ideas = notes
    .filter((note) => note.kind === 'suggestion' && count(note, profile.avoids) === 0)
    .map((note, index) => ({ note, index, score: count(note, profile.likes) }))
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map(({ note }) => note)
  return [
    ...notes.filter((note) => note.kind !== 'suggestion' && note.kind !== 'meet'),
    ...ideas,
    ...notes.filter((note) => note.kind === 'meet'),
  ]
}
