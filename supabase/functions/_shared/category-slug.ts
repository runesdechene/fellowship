// COPIE de apps/web-v2/src/lib/category-slug.ts — ne pas modifier : node apps/web-v2/scripts/sync-push-phrases.mjs
/**
 * QUOI     — le slug de la catégorie d'un festival, lu dans ses tags.
 * POURQUOI — l'affiche absente (poster-category.ts) et l'e-mail du mardi prennent la même catégorie.
 *            Seul dans son fichier : la fonction festivals-email en reçoit une copie
 *            (scripts/sync-push-phrases.mjs).
 * ATTENTION — `events.tags` mêle des noms (V2) et des slugs (V1) : la table connaît les deux.
 *            Une fiche sans catégorie connue prend « Autre ». Biker n'est plus utilisé (Uriel) et
 *            Cinéma est retiré (02/11/2026) : ils tombent aussi sur « Autre ».
 */

/** [slug, nom], dans l'ordre de l'administration. */
const CATEGORIES: [string, string][] = [
  ['fete-medievale', 'Médiéval'],
  ['fantastique', 'Fantastique'],
  ['geek', 'Geek'],
  ['convention-jeu', 'Convention de jeu'],
  ['festival-musique', 'Musique'],
  ['festival-metal', 'Metal'],
  ['foire', 'Foire'],
  ['marche', 'Marché'],
  ['salon', 'Salon'],
  ['litteraire', 'Littéraire'],
  ['historique', 'Historique'],
  ['exposition', 'Exposition'],
  ['tatouage', 'Tatouage'],
  ['marche-noel', 'Marché de Noël'],
  ['marche-createurs', 'Marché de créateurs'],
  ['brocante', 'Brocante'],
  ['culturel', 'Culturel'],
  ['terroir', 'Terroir'],
  ['outdoor', 'Outdoor'],
  ['gastronomique', 'Gastronomique'],
  ['autre', 'Autre'],
]

const SLUG_BY_KEY = new Map<string, string>(
  CATEGORIES.flatMap(([slug, name]) => [
    [slug, slug],
    [name.toLowerCase(), slug],
  ]),
)

/** Le slug de la première catégorie connue ; « autre » sinon. */
export function posterCategory(tags: readonly string[] | null): string {
  for (const tag of tags ?? []) {
    const slug = SLUG_BY_KEY.get(tag.trim().toLowerCase())
    if (slug) return slug
  }
  return 'autre'
}
