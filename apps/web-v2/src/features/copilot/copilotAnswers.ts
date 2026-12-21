/**
 * QUOI     — les réponses du copilote qui écrivent dans la base ; chacune rend de quoi l'annuler.
 * POURQUOI — « Annuler » ramène la note ET remet la base comme avant.
 * ATTENTION — l'abonnement prévient l'autre exposant dès l'écriture : l'annuler ne retire pas sa
 *            notification.
 */
import { NETWORK_CHANGED } from '@/features/community/useNetwork'
import type { Note } from '@/lib/copilot'
import type { AnswerKind } from '@/lib/copilot-memory'
import { followBack } from '@/lib/network'
import { must, supabase } from '@/lib/supabase'

export type Undo = () => Promise<void>

/** Lowe retient la réponse (la dernière fait foi) ; l'annulation l'oublie. */
export async function remember(
  actorId: string,
  note: Note,
  answer: AnswerKind,
  until: Date | null,
): Promise<Undo> {
  must(
    await supabase.from('copilot_answers').upsert({
      actor_id: actorId,
      note_id: note.id,
      kind: note.kind,
      answer,
      until: until?.toISOString() ?? null,
      answered_at: new Date().toISOString(),
    }),
  )
  return () => forget(actorId, note.id)
}

/** Lowe oublie la réponse : la note revient dans la pile (« Annuler », « Ramener »). */
export async function forget(actorId: string, noteId: string): Promise<void> {
  must(
    await supabase.from('copilot_answers').delete().eq('actor_id', actorId).eq('note_id', noteId),
  )
}

/** Une écriture, puis la mémoire : « Annuler » défait les deux. */
export async function andRemember(
  write: Promise<Undo>,
  memory: () => Promise<Undo>,
): Promise<Undo> {
  const undoWrite = await write
  const forget = await memory()
  return async () => {
    await forget()
    await undoWrite()
  }
}

export async function markPaid(
  actorId: string,
  eventId: string,
  personId: string | null,
  before: string | null,
): Promise<Undo> {
  const write = async (status: string | null) => {
    must(
      await supabase
        .from('participations')
        .update({ payment_status: status, acted_by_user_id: personId })
        .eq('actor_id', actorId)
        .eq('event_id', eventId),
    )
  }
  await write('paye')
  return () => write(before)
}

export async function followFriend(actorId: string, friendId: string): Promise<Undo> {
  await followBack(actorId, friendId)
  window.dispatchEvent(new Event(NETWORK_CHANGED))
  return async () => {
    must(
      await supabase
        .from('follows')
        .delete()
        .eq('follower_actor', actorId)
        .eq('following_actor', friendId),
    )
    window.dispatchEvent(new Event(NETWORK_CHANGED))
  }
}

/** Repérer un festival proposé. `insert` : une date déjà posée ailleurs ne se fait pas écraser. */
export async function markInterested(
  actorId: string,
  eventId: string,
  personId: string | null,
): Promise<Undo> {
  must(
    await supabase.from('participations').insert({
      actor_id: actorId,
      event_id: eventId,
      status: 'interesse',
      acted_by_user_id: personId,
    }),
  )
  return async () => {
    must(
      await supabase
        .from('participations')
        .delete()
        .eq('actor_id', actorId)
        .eq('event_id', eventId)
        .eq('status', 'interesse'),
    )
  }
}

export async function dismissSuggestion(actorId: string, eventId: string): Promise<Undo> {
  must(
    await supabase.from('suggestion_dismissals').insert({ actor_id: actorId, event_id: eventId }),
  )
  return () => undismiss(actorId, eventId)
}

/** La suggestion écartée peut revenir (« Annuler », « Reprendre »). */
export async function undismiss(actorId: string, eventId: string): Promise<void> {
  must(
    await supabase
      .from('suggestion_dismissals')
      .delete()
      .eq('actor_id', actorId)
      .eq('event_id', eventId),
  )
}
