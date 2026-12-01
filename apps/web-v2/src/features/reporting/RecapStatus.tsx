/**
 * QUOI     — la pastille en tête du Récap : « Envoyé le 1er décembre à 17:56 », ou « Pas encore envoyé »
 *            pour un mois terminé.
 * POURQUOI — savoir d'un coup d'œil si le mois est parti chez l'expert-comptable (Uriel, 01/12/2026).
 *            Un essai envoyé à soi-même ne compte pas.
 */
import { formatDayMonth, formatTime } from '@/lib/dates'
import type { Recap } from './useRecap'

export function RecapStatus({ sent, finished }: { sent: Recap['envoi']; finished: boolean }) {
  if (!sent) {
    return finished ? (
      <span className="reporting-chip reporting-chip--neutral">Pas encore envoyé</span>
    ) : null
  }
  const when = new Date(sent.le)
  return (
    <span className="reporting-chip reporting-chip--validated" role="status">
      Envoyé le {formatDayMonth(when)} à {formatTime(when)}
    </span>
  )
}
