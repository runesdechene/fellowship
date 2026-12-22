/**
 * QUOI     — ce que Lowe retient des réponses (table copilot_answers) : quelles notes se taisent
 *            encore aujourd'hui.
 * POURQUOI — un « Plus tard » ou un « Pas pour moi » vaut sur tous les appareils, et la routine du
 *            matin lit ces mêmes réponses pour écrire le profil (Uriel, 21/12/2026).
 *            Un « Plus tard » met la note de côté : elle sort de la pile mais reste à portée, sous
 *            la pile, jusqu'à son jour ou jusqu'à ce qu'on la ramène (Uriel, 21/12/2026).
 *            « Revenir sur un choix » relit les refus et les mises de côté du dernier mois (Uriel,
 *            21/12/2026) : on clique parfois « Pas intéressé » sans le vouloir.
 * ATTENTION — un « oui » ne tait rien : c'est la donnée qui change (payé, suivi, repéré). Une note
 *            menant à un autre écran (« Candidater ») revient tant que la tâche n'est pas faite.
 */
import { addDays, dayLabel, daysUntil, formatDayMonth, formatTime } from './dates'

/** « Revenir sur un choix » remonte un mois en arrière. */
export const HISTORY_DAYS = 30

export type AnswerKind = 'yes' | 'no' | 'later'

export interface Answer {
  noteId: string
  answer: string
  /** Jusqu'à quand la note se tait ; null : pour toujours (un « non »). */
  until: string | null
  answeredAt: string
}

export function silenced(answers: Answer[], now: Date): Set<string> {
  return new Set(
    answers
      .filter(
        ({ answer, until }) =>
          (answer === 'no' || answer === 'later') && (until === null || new Date(until) > now),
      )
      .map(({ noteId }) => noteId),
  )
}

/**
 * Les routes à plusieurs déjà prises : un « oui » à « Y aller en groupe ? » ou « Faire la route
 * ensemble ? » a ouvert la conversation, la question ne se repose plus pour ce festival (Uriel,
 * 22/12/2026 : « j'ai créé le groupe, et pourtant la carte revient »).
 */
export function taken(answers: Answer[]): Set<string> {
  return new Set(
    answers
      .filter(({ noteId, answer }) => answer === 'yes' && noteId.startsWith('road:'))
      .map(({ noteId }) => noteId),
  )
}

/** Les notes mises de côté par un « Plus tard » encore en cours : leur fantôme reste visible. */
export function setAside(answers: Answer[], now: Date): Set<string> {
  return new Set(
    answers
      .filter(({ answer, until }) => answer === 'later' && until !== null && new Date(until) > now)
      .map(({ noteId }) => noteId),
  )
}

/** Les refus et mises de côté du dernier mois qui taisent encore leur note, du plus récent au plus ancien. */
export function recentChoices<T extends { id: string }>(
  notes: T[],
  answers: Answer[],
  now: Date,
): { note: T; answer: Answer }[] {
  const quiet = silenced(answers, now)
  const since = addDays(now, -HISTORY_DAYS)
  return answers
    .filter((answer) => quiet.has(answer.noteId) && new Date(answer.answeredAt) > since)
    .sort((a, b) => Date.parse(b.answeredAt) - Date.parse(a.answeredAt))
    .flatMap((answer) => {
      const note = notes.find((candidate) => candidate.id === answer.noteId)
      return note ? [{ note, answer }] : []
    })
}

/** Le groupe (« Aujourd’hui ») et la ligne (« Pas intéressé, à 12:24 ») d'un choix ; `no` : le bouton touché. */
export function choiceLine(no: string, answer: Answer, now: Date): { group: string; line: string } {
  const at = new Date(answer.answeredAt)
  const days = daysUntil(now, at)
  const what =
    answer.answer === 'later' && answer.until
      ? `Mise de côté jusqu’au ${formatDayMonth(new Date(answer.until))}`
      : no
  if (days === 0) return { group: 'Aujourd’hui', line: `${what}, à ${formatTime(at)}` }
  if (days < 7)
    return { group: 'Cette semaine', line: `${what}, ${dayLabel(at, now).toLowerCase()}` }
  return { group: 'Plus tôt ce mois-ci', line: `${what}, le ${formatDayMonth(at)}` }
}
