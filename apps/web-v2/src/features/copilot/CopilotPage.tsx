/**
 * QUOI     — la page Copilote : « Bonjour », le mot qui suit une réponse avec « Annuler », et la pile
 *            de notes.
 * POURQUOI — Uriel, 20/12/2026 : elle remplacera le tableau de bord ; dedans, juste le copilote. Ni
 *            le décor animé de la maquette, ni les sujets.
 * ATTENTION — une autre casquette repart de zéro (`key`) : ni ses réponses ni son « Annuler » ne
 *            passent d'un compte à l'autre.
 */
import { useEffect, useState } from 'react'
import { useAuth } from '@/lib/auth'
import { CopilotDeck, type Leaving } from './CopilotDeck'
import { useCopilot } from './useCopilot'

const SAID_MS = 8000
/** Un peu plus que la sortie d'une note (--copilot-motion). */
const LEAVE_MS = 800

export function CopilotPage() {
  const { actor } = useAuth()
  return <Copilot key={actor?.id} name={actor?.label ?? ''} />
}

function Copilot({ name }: { name: string }) {
  const { notes, ready, failed, said, hush, settled, accept, refuse } = useCopilot()
  const [leaving, setLeaving] = useState<Leaving[]>([])

  useEffect(() => {
    if (!said) return
    const timer = setTimeout(hush, SAID_MS)
    return () => clearTimeout(timer)
  }, [said, hush])

  useEffect(() => {
    if (leaving.length === 0) return
    const timer = setTimeout(() => setLeaving([]), LEAVE_MS)
    return () => clearTimeout(timer)
  }, [leaving])

  return (
    <div className="copilot">
      <header className="copilot__head">
        <h1 className={said ? 'copilot__greeting copilot__greeting--away' : 'copilot__greeting'}>
          Bonjour, <b>{name}</b>
        </h1>
        <div role="status" className="copilot__status">
          {said && (
            <p className="copilot__said">
              <span>{said.text}</span>
              {said.undo && (
                <button type="button" onClick={said.undo}>
                  Annuler
                </button>
              )}
            </p>
          )}
        </div>
      </header>
      {failed ? (
        <p className="copilot__failed" role="alert">
          Tes dates n’ont pas pu être chargées. Recharge la page.
        </p>
      ) : (
        ready && (
          <CopilotDeck
            notes={notes}
            leaving={leaving}
            cheers={settled}
            onAccept={(note) => {
              if (accept(note)) setLeaving((cards) => [...cards, { note, later: false }])
            }}
            onRefuse={(note) => {
              refuse(note)
              setLeaving((cards) => [...cards, { note, later: true }])
            }}
          />
        )
      )}
    </div>
  )
}
