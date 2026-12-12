/**
 * QUOI     — le dessin de l'affiche absente d'un festival.
 * POURQUOI — planche Figma « 2027 — Affiches par défaut » (2704:287), validée par Uriel le
 *            02/11/2026 : une affiche absente devient une fausse affiche de festival, une par
 *            catégorie (category-slug.ts). Les dessins sont dans assets/posters/, un SVG par slug ;
 *            la palette et la police de chaque catégorie vivent dans le CSS (poster-cover.css).
 */

const MOTIFS = import.meta.glob<string>('../assets/posters/*.svg', {
  eager: true,
  query: '?no-inline',
  import: 'default',
})

/** L'adresse du dessin d'une catégorie. */
export function posterMotif(slug: string): string | undefined {
  return MOTIFS[`../assets/posters/${slug}.svg`]
}
