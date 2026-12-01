/**
 * QUOI     — « Les contrôles permanents » : chaque écart de rapprochement, source par source, et les
 *            journées bloquées. Un écart d'un centime se montre sans alerter.
 * POURQUOI — savoir en permanence si une écriture semble illogique (Uriel, 01/12/2026).
 */
import { HomeCard } from '@/features/admin-home/HomeCard'
import type { DayMark as Mark } from '@/lib/reporting'
import type { Flux } from '@/lib/reporting-flux'
import { DayMark } from './DayMark'

function Check({ mark, title, note }: { mark: Mark; title: string; note?: string }) {
  return (
    <li className="reporting-todo__row">
      <DayMark mark={mark} size="l" />
      <span className="reporting-todo__text">
        <strong>{title}</strong>
        {note && <span>{note}</span>}
      </span>
    </li>
  )
}

export function FluxChecks({ flux }: { flux: Flux }) {
  return (
    <HomeCard title="Les contrôles permanents">
      <ul className="reporting-todo">
        {flux.sources.map((source) =>
          source.ecarts.length === 0 ? (
            <Check
              key={source.source}
              mark="envoyee"
              title={`${source.source} : aucun écart de rapprochement`}
            />
          ) : (
            source.ecarts.map((gap) => (
              <Check
                key={gap.message}
                mark={gap.alerte ? 'verifier' : 'vide'}
                title={gap.message}
                note={gap.alerte ? undefined : 'Un centime : montré, sans alerte.'}
              />
            ))
          ),
        )}
        <Check
          mark={flux.bloquees > 0 ? 'verifier' : 'envoyee'}
          title={
            flux.bloquees === 0 ? 'Aucune journée bloquée' : `Journées bloquées : ${flux.bloquees}`
          }
        />
      </ul>
    </HomeCard>
  )
}
