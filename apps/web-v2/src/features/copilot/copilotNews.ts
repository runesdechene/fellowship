/**
 * QUOI     — les nouvelles du réseau que Lowe glisse dans la pile : les festivals ajoutés depuis peu
 *            dans mes catégories, et les comptes que je connais peut-être.
 * POURQUOI — Lowe remplace « Ça bouge » (Uriel, 21/12/2026) ; sortis de useCopilot, qui ne garde
 *            que l'état de la pile.
 */
import type { CopilotSources } from '@/lib/copilot'
import { readFollowReason } from '@/lib/community'
import { HISTORY_DAYS } from '@/lib/copilot-memory'
import { addDays, todayIso } from '@/lib/dates'
import { must, supabase } from '@/lib/supabase'

/** Un festival reste « nouveau » un mois. */
const FRESH_DAYS = 30
const FRESH_SHOWN = 2
/** Les festivals publics ajoutés depuis peu, dans les catégories de mes dates, que je n'ai ni posés ni écartés. */
export async function loadFresh(actorId: string): Promise<CopilotSources['fresh']> {
  const [mine, dismissed] = await Promise.all([
    supabase.from('participations').select('event_id, events!inner(tags)').eq('actor_id', actorId),
    supabase.from('suggestion_dismissals').select('event_id').eq('actor_id', actorId),
  ])
  const known = new Set([...must(mine), ...must(dismissed)].map((row) => row.event_id))
  const tags = [...new Set(must(mine).flatMap((row) => row.events.tags ?? []))]
  if (tags.length === 0) return []
  const response = await supabase
    .from('events')
    .select('id, name, image_url, tags, start_date, end_date')
    .eq('is_private', false)
    .gte('created_at', addDays(new Date(), -FRESH_DAYS).toISOString())
    .gte('start_date', todayIso())
    .overlaps('tags', tags)
    .order('created_at', { ascending: false })
    .limit(FRESH_SHOWN + known.size)
  return must(response)
    .filter((event) => !known.has(event.id))
    .slice(0, FRESH_SHOWN)
    .map((event) => ({
      id: event.id,
      name: event.name,
      imageUrl: event.image_url,
      tags: event.tags,
      startDate: event.start_date,
      endDate: event.end_date,
    }))
}

export async function loadToFollow(actorId: string): Promise<CopilotSources['toFollow']> {
  const rows = must(await supabase.rpc('accounts_to_follow', { p_actor: actorId }))
  return rows.flatMap((row) => {
    const reason = readFollowReason(row.reason)
    return reason ? [{ id: row.id, name: row.name, avatarUrl: row.avatar, reason }] : []
  })
}

/** Les festivals écartés depuis Lowe ce mois-ci : la base ne les propose plus, mais on peut les reprendre. */
export async function loadRefused(actorId: string): Promise<CopilotSources['fresh']> {
  const answers = await supabase
    .from('copilot_answers')
    .select('note_id')
    .eq('actor_id', actorId)
    .eq('kind', 'suggestion')
    .eq('answer', 'no')
    .gte('answered_at', addDays(new Date(), -HISTORY_DAYS).toISOString())
  const ids = must(answers).map((row) => row.note_id.replace('suggestion:', ''))
  if (ids.length === 0) return []
  const response = await supabase
    .from('events')
    .select('id, name, image_url, tags, start_date, end_date')
    .in('id', ids)
    .order('start_date')
  return must(response).map((event) => ({
    id: event.id,
    name: event.name,
    imageUrl: event.image_url,
    tags: event.tags,
    startDate: event.start_date,
    endDate: event.end_date,
    refused: true,
  }))
}
