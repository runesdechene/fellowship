/**
 * QUOI     — l'avatar et le nom d'un prospect, en tête d'une ligne de la page Prospection.
 * POURQUOI — réponses, relances et envois récents se présentent pareil.
 */
import { Avatar } from '@/components/ui/Avatar'
import { toneOf } from '@/lib/prospection'

export function Who({ name, brand }: { name: string | null; brand: string | null }) {
  return (
    <>
      <Avatar
        name={name ?? brand}
        className={`prospection-avatar avatar--tone-${toneOf(brand ?? name ?? '')}`}
      />
      <span className="prospection-row__who">
        <span className="prospection-name">{name ?? brand ?? 'Sans nom'}</span>{' '}
        {name && <span className="prospection-soft">{brand}</span>}
      </span>
    </>
  )
}
