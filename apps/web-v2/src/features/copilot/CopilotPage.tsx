/**
 * QUOI     — l'accueil (`/`) : Lowe qui dit « Bonjour » et combien de notes l'attendent, le mot qui suit une réponse avec « Annuler », le paiement
 *            échoué et l'invitation au téléphone repris du tableau de bord, la pile de notes,
 *            et en bas le décor avec la frise des mois.
 * POURQUOI — Uriel, 20/12/2026 : le copilote remplace le tableau de bord, avec le décor de la
 *            maquette. « Ça bouge » est parti sur Ma communauté (21/12/2026).
 * ATTENTION — une autre casquette repart de zéro (`key`) : ni ses réponses ni son « Annuler » ne
 *            passent d'un compte à l'autre.
 */
import { useEffect, useState } from 'react'
import { useAuth } from '@/lib/auth'
import { usePlan } from '@/lib/usePlan'
import { CopilotDeck, type Leaving } from './CopilotDeck'
import { CopilotOffer } from './CopilotOffer'
import { RobotAwake } from './CopilotRobot'
import { CopilotScene } from './CopilotScene'
import { PaymentBanner } from './PaymentBanner'
import { PhoneInvite } from './PhoneInvite'
import { useShellCopilot } from './copilotContext'

const SAID_MS = 8000
/** Un peu plus que la sortie d'une note (--copilot-motion). */
const LEAVE_MS = 800

export function CopilotPage() {
  const { actor, entities } = useAuth()
  const { conquerant } = usePlan()
  const unpaid = entities.some(
    (entity) => entity.actor_id === actor?.id && entity.subscription_status === 'past_due',
  )
  return (
    <Copilot
      key={actor?.id}
      name={actor?.label ?? ''}
      logo={actor?.avatarUrl ?? null}
      unpaidId={unpaid && actor ? actor.id : null}
      locked={!conquerant}
    />
  )
}

function Copilot({
  name,
  logo,
  unpaidId,
  locked,
}: {
  name: string
  logo: string | null
  unpaidId: string | null
  /** Sans Conquérant : Lowe se montre, ce qu'il offre remplace la pile (Uriel, 21/12/2026). */
  locked: boolean
}) {
  const { notes, months, ready, failed, said, hush, settled, accept, refuse } = useShellCopilot()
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
    <>
      <div className={ready || failed ? 'copilot' : 'copilot copilot--waiting'}>
        {/* Le paysage est déjà là ; Lowe lit tes dates au centre (Uriel, 21/12/2026). */}
        {!ready && !failed && (
          <div className="copilot__loader" role="status" aria-label="Lowe lit tes dates">
            <span />
            <span />
            <span />
          </div>
        )}
        <header className="copilot__head">
          {ready && (notes.length > 0 || locked) && (
            <>
              <RobotAwake cheers={settled} />
              {!locked && <p className="copilot__signature">Lowe, ton copilote</p>}
            </>
          )}
          <h1 className={said ? 'copilot__greeting copilot__greeting--away' : 'copilot__greeting'}>
            {locked ? (
              'Adopte Lowe, ton copilote'
            ) : (
              <>
                Bonjour, <b>{name}</b>
              </>
            )}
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
          {ready && notes.length > 0 && (
            <p className="copilot__count">
              {locked ? 'Il a déjà' : 'J’ai'}{' '}
              {notes.length === 1 ? 'une chose' : `${notes.length} choses`} pour toi aujourd’hui.
            </p>
          )}
        </header>
        <div className="copilot__notices">
          {unpaidId && <PaymentBanner entityId={unpaidId} />}
          <PhoneInvite />
        </div>
        {failed ? (
          <p className="copilot__failed" role="alert">
            Tes dates n’ont pas pu être chargées. Recharge la page.
          </p>
        ) : (
          ready &&
          (locked ? (
            <CopilotOffer />
          ) : (
            <CopilotDeck
              notes={notes}
              leaving={leaving}
              onAccept={(note) => {
                if (accept(note)) setLeaving((cards) => [...cards, { note, later: false }])
              }}
              onRefuse={(note) => {
                refuse(note)
                setLeaving((cards) => [...cards, { note, later: true }])
              }}
            />
          ))
        )}
      </div>
      {!failed && (
        <CopilotScene
          months={ready ? months : []}
          load={notes.length}
          settled={settled}
          logo={logo}
        />
      )}
    </>
  )
}
