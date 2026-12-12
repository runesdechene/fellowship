/**
 * QUOI     — l'auteur d'une version, son visage et son nom : des liens vers sa vitrine.
 * POURQUOI — on veut savoir qui tient la fiche à jour (Uriel, 12/12/2026) ; la liste des versions et
 *            la page d'une version les montrent pareil.
 * ATTENTION — une personne sans enseigne n'a pas de page : du texte simple.
 */
import { Link } from 'react-router-dom'
import { Avatar } from '@/components/ui/Avatar'
import { OfficialBadge } from '@/components/ui/OfficialBadge'
import type { HistoryEntry } from './useEventHistory'

export function AuthorFace({ entry, className }: { entry: HistoryEntry; className: string }) {
  const face = <Avatar src={entry.avatarUrl} name={entry.author} className={className} />
  if (!entry.slug) return face
  // Le visage double le nom : un seul arrêt au clavier, celui du nom.
  return (
    <Link className="history__author" to={`/${entry.slug}`} tabIndex={-1} aria-hidden="true">
      {face}
    </Link>
  )
}

export function AuthorName({ entry }: { entry: HistoryEntry }) {
  if (!entry.slug) return <b>{entry.author}</b>
  return (
    <Link className="history__author" to={`/${entry.slug}`}>
      <b>{entry.author}</b>
      <OfficialBadge actorId={entry.entityId} />
    </Link>
  )
}
