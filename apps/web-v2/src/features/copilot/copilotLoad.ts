/**
 * QUOI     — ce que le copilote lit en plus du tableau de bord et du réseau : festivals repérés,
 *            suggestions, nouvelles, réponses retenues, profil du matin et pile du jour ; et
 *            l'écriture de la pile du jour.
 * POURQUOI — sorti de useCopilot, qui ne garde que l'état de la pile. La pile se fige à la première
 *            ouverture du jour, sur tous les appareils (Uriel, 21/12/2026) : « si tu reviens dans
 *            la journée, tu reviendras le lendemain ».
 * ATTENTION — deux appareils ouverts au même instant : le premier écrit, le second relit sa pile.
 */
import type { CopilotSources } from '@/lib/copilot'
import type { Answer } from '@/lib/copilot-memory'
import { readProfile, type CopilotProfile } from '@/lib/copilot-profile'
import { todayIso } from '@/lib/dates'
import { must, supabase } from '@/lib/supabase'
import { loadFresh, loadRefused, loadToFollow } from './copilotNews'
import { loadSuggestions, type ShownSuggestion } from './useSuggestions'

export interface Extra {
  actorId: string
  marked: CopilotSources['marked']
  suggestions: ShownSuggestion[]
  fresh: CopilotSources['fresh']
  toFollow: CopilotSources['toFollow']
  answers: Answer[]
  profile: CopilotProfile | null
  /** La pile figée du jour ; null tant que la première ouverture du jour ne l'a pas écrite. */
  day: string[] | null
  failed: boolean
}

export async function loadExtra(actorId: string): Promise<Extra> {
  const [response, found, fresh, refused, toFollow, answers, profile, day] = await Promise.all([
    supabase
      .from('participations')
      .select('events!inner(id, name, image_url, tags, registration_deadline)')
      .eq('actor_id', actorId)
      .eq('status', 'interesse')
      .gte('events.registration_deadline', todayIso()),
    loadSuggestions(actorId),
    loadFresh(actorId),
    loadRefused(actorId),
    loadToFollow(actorId),
    supabase
      .from('copilot_answers')
      .select('note_id, answer, until, answered_at')
      .eq('actor_id', actorId),
    supabase
      .from('copilot_profiles')
      .select('profile, updated_at')
      .eq('actor_id', actorId)
      .maybeSingle(),
    supabase
      .from('copilot_days')
      .select('note_ids')
      .eq('actor_id', actorId)
      .eq('day', todayIso())
      .maybeSingle(),
  ])
  const today = must(day)
  const written = must(profile)
  const marked = must(response).flatMap(({ events: event }) =>
    event.registration_deadline
      ? [
          {
            id: event.id,
            name: event.name,
            imageUrl: event.image_url,
            tags: event.tags,
            deadline: event.registration_deadline,
          },
        ]
      : [],
  )
  return {
    actorId,
    marked,
    suggestions: found?.items ?? [],
    fresh: [...fresh, ...refused],
    toFollow,
    answers: must(answers).map((row) => ({
      noteId: row.note_id,
      answer: row.answer,
      until: row.until,
      answeredAt: row.answered_at,
    })),
    profile: written && readProfile(written.profile, written.updated_at, new Date()),
    day: today?.note_ids ?? null,
    failed: false,
  }
}

/** Une lecture ratée : la page le dit, rien ne passe pour vide. */
export function failedExtra(actorId: string): Extra {
  return {
    actorId,
    marked: [],
    suggestions: [],
    fresh: [],
    toFollow: [],
    answers: [],
    profile: null,
    day: null,
    failed: true,
  }
}

/** Fige la pile du jour ; un autre appareil arrivé avant garde la sienne, qu'on relit. */
export async function fixDay(actorId: string, noteIds: string[]): Promise<string[]> {
  const day = todayIso()
  must(
    await supabase
      .from('copilot_days')
      .upsert({ actor_id: actorId, day, note_ids: noteIds }, { ignoreDuplicates: true }),
  )
  const response = await supabase
    .from('copilot_days')
    .select('note_ids')
    .eq('actor_id', actorId)
    .eq('day', day)
    .maybeSingle()
  return must(response)?.note_ids ?? noteIds
}
