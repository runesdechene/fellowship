/**
 * QUOI     — la logique pure des avis d'exposants : la note affichée (« 4,3 »), le nombre
 *            d'étoiles, la signature d'un avis, le rangement par édition.
 * POURQUOI — l'identité d'un auteur est protégée : seule la base (get_event_reviews) dit si elle
 *            peut se montrer, et la signature n'en dit jamais plus.
 */

const SCORE_FORMATTER = new Intl.NumberFormat('fr-FR', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
})

/** « 4,3 » */
export function formatScore(score: number): string {
  return SCORE_FORMATTER.format(score)
}

/** Les étoiles pleines d'une note sur cinq. */
export function starsOf(score: number): number {
  return Math.min(5, Math.max(0, Math.round(score)))
}

/** Le nom quand la base autorise à le montrer. L'édition, elle, se lit en titre du groupe. */
export function reviewSignature(review: {
  identityVisible: boolean
  authorLabel: string | null
}): string {
  return review.identityVisible && review.authorLabel ? review.authorLabel : 'Un exposant inscrit'
}

export interface ReviewEdition<T> {
  eventId: string
  year: number
  /** La moyenne simple de cette édition : le poids de l'âge ne joue que sur la note globale. */
  overall: number
  reviews: T[]
}

/** Range les avis par édition, dans l'ordre reçu (la base rend la plus récente en tête). */
export function byEdition<T extends { eventId: string; year: number; overall: number }>(
  reviews: T[],
): ReviewEdition<T>[] {
  // Pas Map.groupBy : les iPhone d'avant iOS 17.4 ne le connaissent pas.
  const groups = new Map<string, T[]>()
  for (const review of reviews) {
    const group = groups.get(review.eventId)
    if (group) group.push(review)
    else groups.set(review.eventId, [review])
  }
  return [...groups].map(([eventId, list]) => ({
    eventId,
    year: list[0]?.year ?? 0,
    overall: list.reduce((sum, review) => sum + review.overall, 0) / list.length,
    reviews: list,
  }))
}
