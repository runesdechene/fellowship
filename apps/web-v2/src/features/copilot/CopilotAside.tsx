/**
 * QUOI     — les notes mises de côté par « Plus tard » : une ligne chacune, et « Ramener ».
 * POURQUOI — choisir tout de suite paralyse ; une note qu'on ne sait pas encore trancher sort de
 *            la pile sans disparaître (Uriel, 21/12/2026, maquettes « sous la pile » et « au repos »).
 * ATTENTION — sous la pile, chaque ligne dit « Mise de côté » ; au repos, le cadre le dit déjà.
 *            Plusieurs notes ont le même titre (« Y aller ensemble ? ») : le festival ou le compte suit.
 */
import { Undo2 } from 'lucide-react'
import { Avatar } from '@/components/ui/Avatar'
import { Poster } from '@/components/ui/Poster'
import type { Note } from '@/lib/copilot'

interface CopilotAsideProps {
  notes: Note[]
  onRecall: (note: Note) => void
  /** Au repos, quand la pile est vide : un cadre en pointillés au lieu des lignes nues. */
  framed?: boolean
}

export function CopilotAside({ notes, onRecall, framed = false }: CopilotAsideProps) {
  return (
    <ul className={framed ? 'copilot-aside copilot-aside--framed' : 'copilot-aside'}>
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
            {!framed && 'Mise de côté\u00a0: '}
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
