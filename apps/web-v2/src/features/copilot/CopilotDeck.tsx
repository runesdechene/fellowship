/**
 * QUOI     — la pile de notes : celle du dessus se lit et se répond, les suivantes dépassent à
 *            peine, la note réglée part sur le côté ; vide, le robot dort.
 * POURQUOI — maquette du 20/12/2026 : une seule tâche lisible à la fois, l'affiche à gauche, ce qu'il
 *            y a à faire à droite, peu de texte.
 * ATTENTION — les notes cachées sont `inert` : ni clavier ni lecteur d'écran avant leur tour. Elles
 *            partagent toutes la même case de grille, donc la même hauteur, sans rien mesurer.
 */
import { ArrowRight, Ban, Check, Clock, Lock } from 'lucide-react'
import { useEffect, useRef, type CSSProperties } from 'react'
import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { Poster } from '@/components/ui/Poster'
import type { Note, NoteKind } from '@/lib/copilot'
import { useTransitionNavigate } from '@/lib/navigation'
import { RobotAsleep } from './CopilotRobot'

/** Les notes dont le « non » écarte pour de bon. */
const REFUSALS: ReadonlySet<NoteKind> = new Set(['suggestion', 'meet', 'road', 'taste'])

/** Celle qu'on lit, et deux bords dessous. */
const SHOWN = 3

export interface Leaving {
  note: Note
  later: boolean
}

interface CopilotDeckProps {
  notes: Note[]
  leaving: Leaving[]
  onAccept: (note: Note) => void
  onRefuse: (note: Note) => void
  /** Sans Conquérant : la vraie pile, le texte flouté, et Lowe qui invite à la place des réponses. */
  locked: boolean
}

export function CopilotDeck({ notes, leaving, onAccept, onRefuse, locked }: CopilotDeckProps) {
  const deck = useRef<HTMLDivElement>(null)
  const top = notes[0]?.id ?? 'fin'
  const previous = useRef(top)

  // Après une réponse, le clavier et le lecteur d'écran passent à la note suivante.
  useEffect(() => {
    if (previous.current === top) return
    previous.current = top
    deck.current?.querySelector<HTMLElement>('[data-current] h2')?.focus({ preventScroll: true })
  }, [top])

  const here = new Set(notes.map((note) => note.id))
  const cards = [
    ...notes.slice(0, SHOWN).map((note, depth) => ({ note, depth, gone: '' })),
    ...leaving
      .filter(({ note }) => !here.has(note.id))
      .map(({ note, later }) => ({ note, depth: 0, gone: later ? 'left' : 'right' })),
  ]

  return (
    <div className="copilot-deck" ref={deck}>
      {notes.length === 0 && (
        <div className="copilot-rest" data-current>
          <RobotAsleep />
          <h2 className="copilot-note__title" tabIndex={-1}>
            Tout est en ordre.
          </h2>
          {locked && <Invitation />}
        </div>
      )}
      {cards.map(({ note, depth, gone }) => {
        const current = depth === 0 && gone === ''
        return (
          <article
            key={note.id}
            className={gone ? `copilot-note copilot-note--${gone}` : 'copilot-note'}
            style={{ '--depth': depth } as CSSProperties}
            data-current={current || undefined}
            aria-hidden={!current}
            inert={!current}
          >
            {note.event ? (
              <Poster
                className="copilot-note__poster"
                imageUrl={note.event.imageUrl}
                tags={note.event.tags}
              />
            ) : (
              <Avatar
                className="copilot-note__portrait"
                src={note.faces[0]?.avatarUrl}
                name={note.faces[0]?.name}
              />
            )}
            <div
              className={
                locked ? 'copilot-note__words copilot-note__words--veiled' : 'copilot-note__words'
              }
              aria-hidden={locked || undefined}
            >
              {note.event && note.faces.length > 0 && (
                <div className="copilot-note__faces">
                  {note.faces.map((face) => (
                    <Avatar key={face.id} src={face.avatarUrl} name={face.name} />
                  ))}
                </div>
              )}
              <h2 className="copilot-note__title" tabIndex={-1}>
                {note.title}
              </h2>
              <p className="copilot-note__text">{note.text}</p>
            </div>
            {locked ? (
              <Invitation />
            ) : (
              <div className="copilot-note__actions">
                <Button variant="action" onClick={() => onAccept(note)}>
                  <Check size={16} strokeWidth={2} aria-hidden="true" />
                  {note.yes}
                </Button>
                <Button onClick={() => onRefuse(note)}>
                  {/* « Plus tard » n'écarte rien : l'interdit est pour un vrai refus, l'horloge pour remettre. */}
                  {REFUSALS.has(note.kind) ? (
                    <Ban size={16} strokeWidth={2} aria-hidden="true" />
                  ) : (
                    <Clock size={16} strokeWidth={2} aria-hidden="true" />
                  )}
                  {note.no}
                </Button>
              </div>
            )}
          </article>
        )
      })}
    </div>
  )
}

function Invitation() {
  const go = useTransitionNavigate()
  return (
    <div className="copilot-note__invitation">
      <p className="copilot-note__lock">
        <Lock size={14} strokeWidth={2} aria-hidden="true" />
        Passe Conquérant et je te les montre.
      </p>
      <Button variant="pro" onClick={() => go('/pro')}>
        Découvrir Conquérant
        <ArrowRight size={16} strokeWidth={2} aria-hidden="true" />
      </Button>
    </div>
  )
}
