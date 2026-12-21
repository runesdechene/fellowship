/**
 * QUOI     — ce que Lowe retient des réponses (table copilot_answers) : quelles notes se taisent
 *            encore aujourd'hui.
 * POURQUOI — un « Plus tard » ou un « Pas pour moi » vaut sur tous les appareils, et la routine du
 *            matin lit ces mêmes réponses pour écrire le profil (Uriel, 21/12/2026).
 *            Un « Plus tard » met la note de côté : elle sort de la pile mais reste à portée, sous
 *            la pile, jusqu'à son jour ou jusqu'à ce qu'on la ramène (Uriel, 21/12/2026).
 * ATTENTION — un « oui » ne tait rien : c'est la donnée qui change (payé, suivi, repéré). Une note
 *            menant à un autre écran (« Candidater ») revient tant que la tâche n'est pas faite.
 */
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

/** Les notes mises de côté par un « Plus tard » encore en cours : leur fantôme reste visible. */
export function setAside(answers: Answer[], now: Date): Set<string> {
  return new Set(
    answers
      .filter(({ answer, until }) => answer === 'later' && until !== null && new Date(until) > now)
      .map(({ noteId }) => noteId),
  )
}
