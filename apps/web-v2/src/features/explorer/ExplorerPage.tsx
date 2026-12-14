/**
 * QUOI     — l'écran Explorer (/explorer) : le titre, la recherche, le compteur et le podium, puis
 *            soit le mur d'affiches de l'accueil (frise des mois, les plus suivis, ajoutés
 *            récemment, par univers, l'encart Éclaireur), soit les résultats d'une recherche.
 * POURQUOI — « Tous les festivals, d'un seul regard » : maquette Explorer validée par Uriel le
 *            14/12/2026 (planches jour et nuit sur Claude Design).
 * ATTENTION — tout l'état vit dans l'adresse (?q, ?ou, ?rayon, ?quand, ?libre, ?mois,
 *            ?categorie=a,b, ?voir) : le retour du navigateur ramène la recherche d'avant. La
 *            barre se remonte quand l'adresse change. Les catégories cumulables ne se montrent
 *            qu'avec une recherche ; l'accueil entre par les univers.
 *            La loupe de la barre du haut (téléphone) arrive avec `state.focus` : le champ
 *            « Rechercher » prend le clavier.
 */
import { useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { useAuth } from '@/lib/auth'
import {
  FREE_MONTHS,
  WORLD_RAILS,
  inCategory,
  inWorld,
  monthChips,
  quandLabel,
  readRayon,
} from '@/lib/explorer'
import { fetchTags, type TagRow } from '@/lib/tags'
import { usePlan } from '@/lib/usePlan'
import { CategoryChips } from './CategoryChips'
import { EventRail } from './EventRail'
import { LaterTeaser } from './LaterTeaser'
import { MonthStrip } from './MonthStrip'
import { Podium } from './Podium'
import { SearchBar } from './SearchBar'
import { SearchResults, type Tab } from './SearchResults'
import { TopRail } from './TopRail'
import { useExplorer } from './useExplorer'
import { WorldGrid } from './WorldGrid'

/** « 12 festivals », « 1 festival ». */
const festivals = (count: number) => `${String(count)} ${count > 1 ? 'festivals' : 'festival'}`

function readTab(value: string | null): Tab {
  return value === 'festivals' || value === 'exposants' || value === 'passes' ? value : 'tout'
}

export function ExplorerPage() {
  const { actor } = useAuth()
  const [params, setParams] = useSearchParams()
  const arrival: unknown = useLocation().state
  const focus = typeof arrival === 'object' && arrival !== null && 'focus' in arrival
  const [tags, setTags] = useState<TagRow[]>([])

  useEffect(() => {
    let cancelled = false
    async function run() {
      const rows = await fetchTags()
      if (!cancelled) setTags(rows)
    }
    void run()
    return () => {
      cancelled = true
    }
  }, [])

  const q = params.get('q') ?? ''
  const ou = params.get('ou') ?? ''
  const rayon = readRayon(params.get('rayon'))
  const quand = params.get('quand')
  const mois = params.get('mois')
  const libre = params.get('libre') === '1'
  const selected = (params.get('categorie') ?? '').split(',').filter(Boolean)
  const tab = readTab(params.get('voir'))
  const chosen = tags.filter((tag) => selected.includes(tag.slug))

  const { pro } = usePlan()
  const horizon = pro ? null : FREE_MONTHS
  const data = useExplorer(
    { q, ou, quand, rayon, mois, libre, tags: chosen.flatMap((tag) => [tag.name, tag.slug]) },
    actor?.id,
    pro,
  )

  /** Réécrit l'adresse : une valeur vide s'efface plutôt que de traîner en « ?q= ». */
  function update(patch: Record<string, string | null>) {
    const next = new URLSearchParams(params)
    for (const [key, value] of Object.entries(patch)) {
      if (value) next.set(key, value)
      else next.delete(key)
    }
    setParams(next)
  }

  // Les univers qui ont des festivals dans la fenêtre, du plus fourni au moins fourni.
  const worlds = tags
    .map((tag) => ({ tag, events: data.wall.filter((event) => inCategory(event.tags, tag)) }))
    .filter((world) => world.events.length > 0)
    .sort((a, b) => b.events.length - a.events.length)
  // L'encart Éclaireur : en gratuit, sur « Tout » ou sur un mois cadenassé (maquette).
  const locked =
    horizon !== null &&
    (mois === null || monthChips(new Date(), horizon).some((c) => c.value === mois && c.locked))

  return (
    <div className="explorer">
      <section className={data.searching ? 'explorer__top' : 'explorer__top explorer__top--home'}>
        <div className="explorer__intro">
          {!data.searching && (
            <header className="explorer__head">
              <h1 className="explorer__title">Explorer</h1>
              <p className="explorer__subtitle">Tous les festivals, d’un seul regard.</p>
            </header>
          )}
          <SearchBar
            horizon={horizon}
            key={`${q}|${ou}|${rayon ?? ''}|${quand ?? ''}|${String(libre)}`}
            q={q}
            ou={ou}
            rayon={rayon ?? 0}
            quand={quand}
            libre={libre}
            focus={focus}
            onSearch={(next) => {
              update({
                q: next.q,
                ou: next.ou,
                rayon: next.rayon ? String(next.rayon) : null,
                quand: next.quand === '12' ? null : next.quand,
                libre: next.libre ? '1' : null,
                voir: null,
              })
            }}
          />
          {!data.searching && data.total > 0 && (
            <p className="explorer__count">
              {data.total} {data.total > 1 ? 'festivals à venir' : 'festival à venir'}, et de
              nouveaux chaque semaine
            </p>
          )}
        </div>
        {!data.searching && <Podium scouts={data.scouts} />}
      </section>

      {data.searching ? (
        <CategoryChips
          tags={tags}
          selected={selected}
          onChange={(slugs) => {
            update({ categorie: slugs.join(',') })
          }}
        />
      ) : (
        <MonthStrip
          mois={mois}
          horizon={horizon}
          onChange={(next) => {
            update({ mois: next })
          }}
        />
      )}

      {data.error && <p className="explorer__state">{data.error}</p>}
      {data.loading && <p className="explorer__state">Chargement…</p>}

      {!data.loading &&
        !data.error &&
        (data.searching ? (
          <SearchResults
            label={q || ou || chosen[0]?.name || quandLabel(quand ?? '')}
            events={data.results}
            past={data.past}
            exhibitors={data.exhibitors}
            hiddenCount={data.hiddenCount}
            tab={tab}
            onTab={(next) => {
              update({ voir: next === 'tout' ? null : next })
            }}
            onMark={(event) => void data.toggleMark(event)}
            onFollow={(exhibitor) => void data.toggleFollow(exhibitor)}
          />
        ) : (
          <div
            className={
              data.refreshing ? 'explorer__wall explorer__wall--refreshing' : 'explorer__wall'
            }
          >
            <TopRail events={data.top} />
            <EventRail
              title="Ajoutés récemment"
              subtitle={festivals(data.recent.length)}
              events={data.recent}
            />
            {WORLD_RAILS.map(({ title, slugs }) => {
              const events = data.wall.filter((event) => inWorld(event.tags, slugs, tags))
              return (
                <EventRail
                  key={title}
                  title={title}
                  events={events}
                  more={`/explorer?categorie=${slugs.join(',')}`}
                />
              )
            })}
            <WorldGrid
              worlds={worlds.map(({ tag, events }) => ({
                tag,
                count: events.length,
                to: `/explorer?categorie=${tag.slug}`,
              }))}
            />
            {/* Un festival qui manque s'ajoute d'ici, au bout du mur (Uriel, 14/12/2026). */}
            <p className="explorer__add">
              <Link className="button button--action explorer__add-button" to="/evenements/nouveau">
                <Plus size={20} strokeWidth={2} aria-hidden />
                Ajouter un événement
              </Link>
            </p>
            {locked && <LaterTeaser count={data.hiddenCount} events={data.later} />}
          </div>
        ))}
    </div>
  )
}
