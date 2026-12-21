/**
 * QUOI     — l'accueil (`/`) : Lowe qui dit « Bonjour » et combien de notes l'attendent, le paiement
 *            échoué et l'invitation au téléphone repris du tableau de bord, la pile de notes, sous
 *            elle la gélule qui suit une réponse avec « Annuler » et le lien « Revenir sur un choix »,
 *            et en bas le décor avec la frise des mois.
 * POURQUOI — Uriel, 20/12/2026 : le copilote remplace le tableau de bord, avec le décor de la
 *            maquette. « Ça bouge » est parti sur Ma communauté (21/12/2026).
 * ATTENTION — une autre casquette repart de zéro (`key`) : ni ses réponses ni son « Annuler » ne
 *            passent d'un compte à l'autre.
 */
import { History, Undo2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/lib/auth'
import { usePlan } from '@/lib/usePlan'
import { CopilotDeck, type Leaving } from './CopilotDeck'
import { CopilotOffer } from './CopilotOffer'
import { RobotAwake } from './CopilotRobot'
import { CopilotScene } from './CopilotScene'
import { PaymentBanner } from './PaymentBanner'
import { PhoneInvite } from './PhoneInvite'
import { useShellCopilot } from './copilotContext'
import { monthsWindow } from '@/lib/dates'

const SAID_MS = 5000
const LOAD_KEY = 'flwsh-copilot-load'

/** Le relief de la dernière visite : les collines sont déjà là pendant que Lowe lit (Uriel, 21/12/2026). */
function readLoad(): number {
  try {
    return Number(localStorage.getItem(LOAD_KEY)) || 0
  } catch {
    return 0
  }
}
/** La frise est déjà posée pendant la lecture : la scène a sa taille finale dès l'ouverture. */
const EMPTY_MONTHS = monthsWindow(12).map((slot) => ({ ...slot, count: 0 }))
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
  const {
    notes,
    aside,
    choices,
    months,
    ready,
    failed,
    said,
    hush,
    settled,
    accept,
    refuse,
    later,
    recall,
  } = useShellCopilot()
  const [leaving, setLeaving] = useState<Leaving[]>([])
  const [lastLoad] = useState(readLoad)

  useEffect(() => {
    if (!ready) return
    try {
      localStorage.setItem(LOAD_KEY, String(notes.length))
    } catch {
      /* stockage indisponible : les collines poussent à l'ouverture, comme avant */
    }
  }, [ready, notes.length])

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
      <div className="copilot">
        <header className="copilot__head">
          {/* Lowe est là dès l'ouverture ; il ne s'endort qu'une fois tout lu et réglé. */}
          {(!ready || notes.length > 0 || locked) && (
            <>
              <RobotAwake cheers={settled} />
              {!locked && <p className="copilot__signature">Lowe, ton copilote</p>}
            </>
          )}
          <h1 className="copilot__greeting">
            {locked ? (
              'Adopte Lowe, ton copilote'
            ) : (
              <>
                Bonjour, <b>{name}</b>
              </>
            )}
          </h1>
          {ready ? (
            notes.length > 0 && (
              <p className="copilot__count">
                {locked ? 'Il a déjà' : 'J’ai'}{' '}
                {notes.length === 1 ? 'une chose' : `${notes.length} choses`} pour toi aujourd’hui.
              </p>
            )
          ) : (
            <p className="copilot__count" aria-hidden="true">
              <span className="copilot-placeholder">J’ai 8 choses pour toi aujourd’hui.</span>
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
        ) : !ready ? (
          <NotePlaceholder />
        ) : locked ? (
          <CopilotOffer />
        ) : (
          <CopilotDeck
            notes={notes}
            aside={aside}
            leaving={leaving}
            onAccept={(note) => {
              if (accept(note)) setLeaving((cards) => [...cards, { note, later: false }])
            }}
            onRefuse={(note) => {
              refuse(note)
              setLeaving((cards) => [...cards, { note, later: true }])
            }}
            onLater={(note) => {
              later(note)
              setLeaving((cards) => [...cards, { note, later: true }])
            }}
            onRecall={recall}
          />
        )}
        {/* Sous la note, près du bouton qu'on vient de toucher (Uriel, 21/12/2026). */}
        <div role="status" className="copilot__status">
          {said && (
            <p className="copilot__said">
              <span>{said.text}</span>
              {said.undo && (
                <button type="button" onClick={said.undo}>
                  <Undo2 aria-hidden="true" />
                  Annuler
                </button>
              )}
            </p>
          )}
        </div>
        {ready && !locked && choices.length > 0 && (
          <Link className="copilot__history" to="/historique">
            <History aria-hidden="true" />
            Revenir sur un choix
          </Link>
        )}
      </div>
      {!failed && (
        <CopilotScene
          months={ready ? months : EMPTY_MONTHS}
          load={ready ? notes.length : lastLoad}
          settled={settled}
          logo={logo}
        />
      )}
    </>
  )
}

/** Une note sans contenu, dans la typographie d'une vraie : rien ne bouge quand la vraie arrive. */
function NotePlaceholder() {
  return (
    <div className="copilot-deck" aria-hidden="true">
      <div className="copilot-note">
        <span className="copilot-note__poster copilot-placeholder" />
        <div className="copilot-note__words">
          <p className="copilot-note__title">
            <span className="copilot-placeholder">Lowe a une idée pour toi</span>
          </p>
          <p className="copilot-note__text">
            <span className="copilot-placeholder">
              Il relit tes dates, tes festivals et tes amis pour te dire quoi faire en premier.
            </span>
          </p>
        </div>
        <div className="copilot-note__actions">
          <span className="copilot-placeholder copilot-placeholder--button" />
          <span className="copilot-placeholder copilot-placeholder--button" />
        </div>
      </div>
    </div>
  )
}
