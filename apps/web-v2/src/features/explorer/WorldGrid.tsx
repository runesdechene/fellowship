/**
 * QUOI     — « Parcourir par univers » : une tuile par catégorie qui a des festivals dans la
 *            fenêtre, aux couleurs et à la police de sa fausse affiche, avec son nombre.
 * POURQUOI — maquette Explorer validée le 14/12/2026 : on entre dans le catalogue par son univers.
 * ATTENTION — la palette vient de `[data-category]` (2-semantic.css), la même que les affiches
 *            absentes. Une tuile ouvre la liste de sa catégorie (?categorie, ?quand).
 */
import { Link } from 'react-router-dom'
import { posterCategory } from '@/lib/category-slug'
import type { TagRow } from '@/lib/tags'

export interface World {
  tag: TagRow
  count: number
  to: string
}

export function WorldGrid({ worlds }: { worlds: World[] }) {
  if (worlds.length === 0) return null
  return (
    <section className="worlds">
      <h2 className="rail__title">Parcourir par univers</h2>
      <div className="worlds__grid">
        {worlds.map(({ tag, count, to }) => (
          <Link
            key={tag.slug}
            className="worlds__tile"
            data-category={posterCategory([tag.slug, tag.name])}
            to={to}
          >
            <span className="worlds__name">{tag.name}</span>
            <span className="worlds__count">
              {count} {count > 1 ? 'festivals' : 'festival'}
            </span>
          </Link>
        ))}
      </div>
    </section>
  )
}
