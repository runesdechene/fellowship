/**
 * QUOI     — ce que le copilote retient d'un « Plus tard » : la note, et le jour où elle revient.
 * POURQUOI — une note écartée ne doit pas revenir à chaque visite, ni disparaître pour de bon.
 * ATTENTION — shortcut: retenu sur l'appareil, par compte ; passer à une table quand le copilote
 *            remplacera le tableau de bord, pour suivre l'exposant du téléphone à l'ordinateur.
 */
export type Snoozed = Record<string, number>

export function stillSnoozed(raw: string | null, now: number): Snoozed {
  let saved: unknown
  try {
    saved = JSON.parse(raw ?? '{}')
  } catch {
    return {}
  }
  if (typeof saved !== 'object' || saved === null) return {}
  return Object.fromEntries(
    Object.entries(saved).filter(
      (entry): entry is [string, number] => typeof entry[1] === 'number' && entry[1] > now,
    ),
  )
}

const keyOf = (actorId: string) => `flwsh-copilote-${actorId}`

export function readSnoozed(actorId: string): Snoozed {
  try {
    return stillSnoozed(localStorage.getItem(keyOf(actorId)), Date.now())
  } catch {
    return {}
  }
}

/** `until` null : la note revient tout de suite (« Annuler »). */
export function snooze(actorId: string, noteId: string, until: number | null): void {
  const { [noteId]: _, ...others } = readSnoozed(actorId)
  try {
    localStorage.setItem(
      keyOf(actorId),
      JSON.stringify(until === null ? others : { ...others, [noteId]: until }),
    )
  } catch {
    /* stockage indisponible : la réponse vaut pour cette visite seulement */
  }
}
