/**
 * QUOI     — l'écran Ma communauté : titre, « Ça bouge dans ton réseau », le fil choisi (« Mes abonnements » ou « Toute la
 *            plateforme ») puis ses filtres, dans l'adresse, « Ça se rassemble », le fil
 *            groupé par jour, et à droite « Ta communauté », « Où vous vous croiserez » et
 *            « Tu connais peut-être ».
 * POURQUOI — lot 9a, maquette 2212:2 : d'abord ce que vit la tribu, ensuite agrandir son réseau.
 *            « Toute la plateforme » montre tout le monde, ce qui est public seulement ; les
 *            filtres par type viennent dessous, au second rang (Uriel, 01/11/2026). Le fil
 *            s'ouvre sur ses abonnements, la plateforme seulement pour qui ne suit personne, et
 *            ce qui est arrivé depuis la dernière visite se marque nouveau (11/11/2026).
 *            L'écran n'invente rien : useCommunity lit, lib/community.ts dit.
 */
import { useEffect, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Segmented } from '@/components/ui/Segmented'
import { MomentsSection } from '@/features/moments/MomentsSection'
import { useAuth } from '@/lib/auth'
import { useOfficials } from '@/lib/useOfficials'
import {
  canFollow,
  feedFor,
  gatheringOf,
  readScope,
  readTab,
  type CommunityTab,
  type FeedScope,
  type FeedLine,
  type FeedPerson,
} from '@/lib/community'
import { groupByDay } from '@/lib/notifications'
import { CrossingCard } from './CrossingCard'
import { FeedItem } from './FeedItem'
import { Gathering } from './Gathering'
import { NetworkCard } from './NetworkCard'
import { ToFollowCard } from './ToFollowCard'
import { useCommunity } from './useCommunity'
import { useNetwork } from './useNetwork'

const TABS: { key: CommunityTab; label: string }[] = [
  { key: 'tout', label: 'Tout' },
  { key: 'ou', label: 'Où ils vont' },
  { key: 'avis', label: 'Avis' },
  { key: 'reseau', label: 'Réseau' },
]

const SCOPES: { value: FeedScope; label: string }[] = [
  { value: 'reseau', label: 'Mes abonnements' },
  { value: 'plateforme', label: 'Toute la plateforme' },
]

/** Le compte que Suivre ajouterait sur cette ligne : l'arrivant, ou le compte suivi. */
function followTarget(line: FeedLine): FeedPerson | null {
  if (line.kind === 'arrival') return line.who
  if (line.kind === 'follow') return line.target
  return null
}

/** Une page par compte : changer d'enseigne repart de zéro, jamais avec le réseau de l'autre. */
export function CommunityPage() {
  const { actor } = useAuth()
  return <CommunityScreen key={actor?.id ?? ''} />
}

function CommunityScreen() {
  const { actor, person, entities } = useAuth()
  const [params, setParams] = useSearchParams()
  const requested = readScope(params.get('fil'))
  const tab = readTab(params.get('voir'))
  const {
    scope,
    seen,
    lines,
    hasMore,
    crossing,
    toFollow,
    followed,
    loading,
    error,
    loadingMore,
    moreFailed,
    loadMore,
    follow,
    mark,
  } = useCommunity(actor?.id, requested, tab)

  // Le fil choisi par défaut s'écrit dans l'adresse : un premier Suivre ne fait pas basculer la page.
  useEffect(() => {
    if (requested || loading || error) return
    setParams(
      (current) => {
        const next = new URLSearchParams(current)
        next.set('fil', scope)
        return next
      },
      { replace: true },
    )
  }, [requested, loading, error, scope, setParams])
  const { network, answered, followBack, decline } = useNetwork()
  const officials = useOfficials()
  const friends = useMemo(
    () => new Set((network?.friends ?? []).map((member) => member.id)),
    [network],
  )
  const own = useMemo(
    () =>
      new Set([...entities.map((entity) => entity.actor_id), ...(person ? [person.actor_id] : [])]),
    [entities, person],
  )

  const now = new Date()
  // Après une lecture ratée, rien d'ancien ne reste à l'écran : seul le message parle.
  const gathering = !error && (tab === 'tout' || tab === 'ou') ? gatheringOf(lines) : null
  const groups = groupByDay(feedFor(lines, tab), now)

  /** Le fil et le filtre vivent chacun dans l'adresse ; changer l'un garde l'autre. */
  function choose(key: 'fil' | 'voir', value: string | null) {
    setParams(
      (current) => {
        const next = new URLSearchParams(current)
        if (value) next.set(key, value)
        else next.delete(key)
        return next
      },
      { replace: true },
    )
  }

  function followable(line: FeedLine): FeedPerson | null {
    const target = followTarget(line)
    return target && canFollow(target.id, followed, own, officials) ? target : null
  }

  return (
    <div className="community">
      <header className="community__header">
        <h1 className="community__title">Ma communauté</h1>
        <p className="community__lead">Ce que vit ta tribu, et ce qui bouge sur Fellowship.</p>
        <MomentsSection />
        <div className="community__scope">
          <Segmented
            label="Fil"
            options={SCOPES}
            value={scope}
            onChange={(next) => choose('fil', next)}
          />
        </div>
        <div className="community__tabs" role="group" aria-label="Filtrer le fil">
          {TABS.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              className={key === tab ? 'community__tab community__tab--on' : 'community__tab'}
              aria-pressed={key === tab}
              onClick={() => choose('voir', key === 'tout' ? null : key)}
            >
              {/* Sur la plateforme, pas d'abonnements entre inconnus : ce filtre n'a que les arrivées. */}
              {key === 'reseau' && scope === 'plateforme' ? 'Arrivées' : label}
            </button>
          ))}
        </div>
      </header>

      <div className="community__body">
        <div className="community__feed">
          {gathering && <Gathering line={gathering} onMark={mark} />}
          {error ? (
            <p className="community__note">La communauté n’a pas pu être chargée.</p>
          ) : loading ? null : groups.length === 0 ? (
            <p className="community__note">Suis des exposants pour voir ce qu’ils préparent.</p>
          ) : (
            groups.map((group) => (
              <section key={group.label} className="community__day">
                <h2 className="community__day-label">{group.label}</h2>
                <ul className="community__list">
                  {group.items.map((line) => (
                    <FeedItem
                      key={line.id}
                      line={line}
                      now={now}
                      followable={followable(line)}
                      onFollow={follow}
                      friend={!!line.who && friends.has(line.who.id)}
                      // Nouveau : ce que la pastille a compté, donc seulement dans ses abonnements.
                      fresh={scope === 'reseau' && seen !== null && line.at > seen}
                    />
                  ))}
                </ul>
              </section>
            ))
          )}
          {!error && hasMore && (
            <div className="community__more">
              {moreFailed && (
                <p className="community__note">
                  Les nouvelles plus anciennes n’ont pas pu être chargées.
                </p>
              )}
              <button
                type="button"
                className="community__more-button"
                onClick={() => void loadMore()}
                disabled={loadingMore}
              >
                {loadingMore ? 'Chargement…' : 'Afficher plus'}
              </button>
            </div>
          )}
        </div>

        <aside className="community__side">
          {!error && network && (
            <NetworkCard
              network={network}
              answered={answered}
              onFollow={followBack}
              onDecline={decline}
            />
          )}
          {!error && <CrossingCard crossing={crossing} />}
          {!error && (
            <ToFollowCard
              accounts={toFollow}
              followed={followed}
              onFollow={(id) => void follow(id)}
            />
          )}
        </aside>
      </div>
    </div>
  )
}
