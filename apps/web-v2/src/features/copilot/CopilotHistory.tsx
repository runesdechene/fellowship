/**
 * QUOI     — « Revenir sur un choix » (`/historique`) : les refus et mises de côté du dernier mois,
 *            par jour, et « Reprendre », qui remet la note sur le dessus de la pile.
 * POURQUOI — on clique parfois « Pas intéressé » sans le vouloir, et la gélule « Annuler » ne dure
 *            que cinq secondes (Uriel, 21/12/2026, maquette « Revenir sur un choix »).
 * ATTENTION — seules les notes que Lowe sait encore refaire se montrent : une date passée ou un
 *            compte supprimé ne se reprend plus.
 */
import { Navigate } from 'react-router-dom'
import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { Poster } from '@/components/ui/Poster'
import { choiceLine } from '@/lib/copilot-memory'
import { useTransitionNavigate } from '@/lib/navigation'
import { useDeclarePageChrome } from '@/lib/page-chrome'
import { usePlan } from '@/lib/usePlan'
import { useShellCopilot } from './copilotContext'

export function CopilotHistory() {
  const { conquerant } = usePlan()
  const { choices, ready, failed, recall, hush } = useShellCopilot()
  const go = useTransitionNavigate()
  useDeclarePageChrome({ poster: null, lead: null, back: '/' })

  if (!conquerant) return <Navigate to="/copilote" replace />
  const now = new Date()
  const lines = choices.map((choice) => ({
    ...choice,
    ...choiceLine(choice.note.no, choice.answer, now),
  }))
  const groups = [...new Set(lines.map(({ group }) => group))]

  return (
    <div className="copilot-history">
      <header className="copilot-history__header">
        <h1 className="copilot-history__title">Revenir sur un choix</h1>
        <p className="copilot-history__lead">
          Tes réponses à Lowe des 30 derniers jours. « Reprendre » remet la note sur le dessus de la
          pile.
        </p>
      </header>
      {failed && <p className="copilot-history__lead">Tes réponses n’ont pas pu être chargées.</p>}
      {ready && !failed && lines.length === 0 && (
        <p className="copilot-history__lead">Rien à reprendre : tu n’as rien écarté ce mois-ci.</p>
      )}
      {groups.map((group) => (
        <section key={group}>
          <h2 className="copilot-history__group">{group}</h2>
          <ul className="copilot-history__list">
            {lines
              .filter((choice) => choice.group === group)
              .map(({ note, line }) => (
                <li key={note.id} className="copilot-history__item">
                  {note.event ? (
                    <Poster
                      className="copilot-history__poster"
                      imageUrl={note.event.imageUrl}
                      tags={note.event.tags}
                    />
                  ) : (
                    <Avatar
                      className="copilot-history__face"
                      src={note.faces[0]?.avatarUrl}
                      name={note.faces[0]?.name}
                    />
                  )}
                  <span className="copilot-history__words">
                    <span className="copilot-history__name">
                      {note.title}{' '}
                      <span className="copilot-history__about">
                        {note.event?.name ?? note.faces[0]?.name}
                      </span>
                    </span>
                    <span className="copilot-history__line">{line}</span>
                  </span>
                  <Button
                    onClick={() => {
                      // La gélule d'avant ne doit pas revenir avec la note : son « Annuler » est périmé.
                      hush()
                      recall(note)
                      go('/')
                    }}
                  >
                    Reprendre
                  </Button>
                </li>
              ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
