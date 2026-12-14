/**
 * QUOI     — « Les éclaireurs du mois » : les trois acteurs qui ont ajouté le plus de festivals ce
 *            mois-ci, sur un podium (l'or au centre, l'argent à gauche, le bronze à droite).
 * POURQUOI — maquette Explorer validée le 14/12/2026 : remercier ceux qui remplissent la base, dans
 *            le style de la barre latérale (fond sable, marches de l'entrée active).
 * ATTENTION — sans personne ce mois-ci, le podium se tait : jamais de noms inventés.
 */
import { Trophy } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Avatar } from '@/components/ui/Avatar'
import { toneOf } from '@/lib/prospection'
import type { Scout } from '@/lib/scouts'

const MEDALS = [
  { place: 'or', label: 'Médaille d’or' },
  { place: 'argent', label: 'Médaille d’argent' },
  { place: 'bronze', label: 'Médaille de bronze' },
] as const

/** La médaille : un ruban et un disque, peints par le CSS (podium__medal--or…). */
function Medal({ place, label }: (typeof MEDALS)[number]) {
  return (
    <svg
      className={`podium__medal podium__medal--${place}`}
      viewBox="0 0 30 36"
      role="img"
      aria-label={label}
    >
      <path className="podium__ribbon" d="M8 0h6l3 12h-6zM22 0h-6l-3 12h6z" />
      <circle className="podium__disc" cx="15" cy="23" r="11" />
      <circle className="podium__ring" cx="15" cy="23" r="7.5" />
    </svg>
  )
}

export function Podium({ scouts }: { scouts: Scout[] }) {
  if (scouts.length === 0) return null
  return (
    <aside className="podium" aria-labelledby="podium-titre">
      <header className="podium__head">
        <Trophy className="podium__cup" size={18} strokeWidth={2} aria-hidden />
        <span className="podium__titles">
          <h2 id="podium-titre" className="podium__title">
            Les éclaireurs du mois
          </h2>
          <span className="podium__subtitle">Ceux qui ont ajouté le plus de festivals</span>
        </span>
      </header>
      <ol className="podium__steps">
        {scouts.map((scout, index) => {
          const medal = MEDALS[index] ?? MEDALS[2]
          return (
            <li key={scout.actorId} className={`podium__step podium__step--${medal.place}`}>
              {/* Sans photo, l'initiale sur sa pastille teintée, la même pour le même nom. */}
              <Avatar
                className={`podium__avatar avatar--tone-${toneOf(scout.name)}`}
                src={scout.avatarUrl}
                name={scout.name}
              />
              <span className="podium__who">
                {scout.slug ? (
                  <Link className="podium__name" to={`/${scout.slug}`}>
                    {scout.name}
                  </Link>
                ) : (
                  <span className="podium__name">{scout.name}</span>
                )}
                <span className="podium__count">
                  {scout.count} {scout.count > 1 ? 'festivals' : 'festival'}
                </span>
              </span>
              <span className="podium__block">
                <Medal {...medal} />
              </span>
            </li>
          )
        })}
      </ol>
    </aside>
  )
}
