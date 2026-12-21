/**
 * QUOI     — le profil qu'écrit chaque matin la routine IA (table copilot_profiles) : les catégories
 *            qu'un compte aime et celles qu'il écarte ; et ce qu'en fait Lowe sur ses idées.
 * POURQUOI — Uriel, 21/12/2026 : Lowe sera une IA ; en attendant, une routine sur son PC écrit les
 *            profils, et l'app s'en sert pour trier. Sans profil, ou s'il date, rien ne change.
 * ATTENTION — le profil ne touche qu'aux idées (« Et celui-là ? », « Nouveau sur Fellowship ») :
 *            une tâche (payer, candidater) ne se cache jamais derrière un goût.
 */
import type { Note } from './copilot'
import type { Answer } from './copilot-memory'
import type { Category } from './copilot-tastes'
import { addDays } from './dates'

export interface CopilotProfile {
  likes: string[]
  avoids: string[]
  /** Les catégories que Lowe doit demander avant de les écarter (lib/copilot-tastes.ts). */
  ask: Category[]
  /** Quand la routine l'a écrit : une réponse plus ancienne est déjà comptée dans `ask`. */
  writtenAt: string
}

/** Au-delà, la routine ne tourne plus : Lowe retombe sur ses règles. */
const FRESH_DAYS = 7

const words = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : []

export function readProfile(raw: unknown, updatedAt: string, now: Date): CopilotProfile | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return null
  if (new Date(updatedAt) < addDays(now, -FRESH_DAYS)) return null
  const profile = raw as Record<string, unknown>
  const ask = Array.isArray(profile.ask)
    ? profile.ask.flatMap((item: unknown) => {
        if (typeof item !== 'object' || item === null) return []
        const { slug, name } = item as Record<string, unknown>
        return typeof slug === 'string' && typeof name === 'string' ? [{ slug, name }] : []
      })
    : []
  return { likes: words(profile.likes), avoids: words(profile.avoids), ask, writtenAt: updatedAt }
}

/**
 * Les catégories à demander, moins celles déjà répondues depuis le matin. Après un « Oui, toujours »,
 * la routine reposera la question au bout de trois nouveaux refus : une réponse plus ancienne que le
 * profil ne la tait donc pas.
 */
export function stillToAsk(profile: CopilotProfile | null, answers: Answer[]): Category[] {
  if (!profile) return []
  return profile.ask.filter(
    (category) =>
      !answers.some(
        (a) =>
          a.noteId === `taste:${category.slug}` &&
          new Date(a.answeredAt) > new Date(profile.writtenAt),
      ),
  )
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
