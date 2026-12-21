/**
 * QUOI     — ce qu'un compte écarte, d'après ses réponses à Lowe : les catégories à lui demander
 *            (« Ça t'intéresse toujours ? ») et celles qu'il a dit ne plus vouloir.
 * POURQUOI — Uriel, 21/12/2026 : trois « Pas pour moi » nets sur une catégorie, puis Lowe demande ;
 *            il n'écarte aucune catégorie sans l'avoir demandé une fois. Lu par la routine du matin
 *            (scripts/lowe-profils.mts), jamais deviné par l'IA.
 * ATTENTION — une catégorie s'écrit de deux façons sur les fiches (« Médiéval », « fete-medievale ») :
 *            tout se compte par la ligne de la table des catégories, son slug.
 */
export const NO_BEFORE_ASKING = 3

export interface Category {
  slug: string
  name: string
}

export interface TasteAnswer {
  kind: string
  noteId: string
  answer: string
  answeredAt: string
  /** Les catégories du festival de la note, telles qu'écrites sur la fiche. */
  tags: string[]
}

export function tastes(
  categories: Category[],
  answers: TasteAnswer[],
  /** Les catégories écrites sur mes dates inscrites ou en cours : on ne demande pas ce qu'on fait. */
  heldTags: string[],
): { avoids: string[]; ask: Category[] } {
  const owner = new Map(
    categories.flatMap((c) => [[c.slug, c.slug] as const, [c.name, c.slug] as const]),
  )
  const slugs = (tags: string[]) => new Set(tags.flatMap((tag) => owner.get(tag) ?? []))
  const held = slugs(heldTags)
  const avoids: string[] = []
  const ask: Category[] = []
  for (const category of categories) {
    const asked = answers.find((a) => a.kind === 'taste' && a.noteId === `taste:${category.slug}`)
    if (asked?.answer === 'no') {
      avoids.push(category.slug, category.name)
      continue
    }
    const refusals = answers.filter(
      (a) =>
        a.kind === 'suggestion' &&
        a.answer === 'no' &&
        (!asked || a.answeredAt > asked.answeredAt) &&
        slugs(a.tags).has(category.slug),
    ).length
    if (refusals >= NO_BEFORE_ASKING && !held.has(category.slug)) ask.push(category)
  }
  return { avoids, ask }
}
