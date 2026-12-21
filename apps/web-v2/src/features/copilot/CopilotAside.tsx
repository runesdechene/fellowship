/**
 * QUOI     — au repos, les notes mises de côté par « Plus tard » : une ligne chacune, et « Ramener ».
 * POURQUOI — choisir tout de suite paralyse ; une note qu'on ne sait pas encore trancher sort de
 *            la pile sans disparaître (Uriel, 21/12/2026, maquettes « sous la pile » et « au repos »).
 * ATTENTION — tant que la pile n'est pas vide, elles se taisent : seule la gélule sous la note permet
 *            d'annuler la dernière (Uriel, 21/12/2026). Plusieurs notes ont le même titre (« Y aller ensemble ? ») : le festival ou le compte suit.
 */
import { Undo2 } from 'lucide-react'
import { Avatar } from '@/components/ui/Avatar'
import { Poster } from '@/components/ui/Poster'
import type { Note } from '@/lib/copilot'

interface CopilotAsideProps {
  notes: Note[]
  onRecall: (note: Note) => void
}

export function CopilotAside({ notes, onRecall }: CopilotAsideProps) {
  return (
    <ul className="copilot-aside">
      {notes.map((note) => (
        <li key={note.id} className="copilot-aside__note">
          {note.event ? (
            <Poster
              className="copilot-aside__poster"
              imageUrl={note.event.imageUrl}
              tags={note.event.tags}
            />
          ) : (
            <Avatar
              className="copilot-aside__face"
              src={note.faces[0]?.avatarUrl}
              name={note.faces[0]?.name}
            />
          )}
          <span className="copilot-aside__title">
            <b>{note.title}</b>{' '}
            <span className="copilot-aside__about">{note.event?.name ?? note.faces[0]?.name}</span>
          </span>
          <button type="button" className="copilot-aside__back" onClick={() => onRecall(note)}>
            <Undo2 size={15} strokeWidth={2} aria-hidden="true" />
            Ramener
          </button>
        </li>
      ))}
    </ul>
  )
}
