/**
 * QUOI     — charge l'Explorer : à l'accueil, le mur (tous les festivals de la fenêtre, les plus
 *            suivis, les ajoutés récemment), le compteur, le podium et, en gratuit, ce que
 *            l'horizon cache ; avec une recherche, les festivals, les exposants et les festivals
 *            passés trouvés (« Quand » → Passés : les passés seuls).
 * POURQUOI — un seul chargement par état de l'adresse (?q, ?ou, ?quand, ?mois, ?libre,
 *            ?categorie), selon le patron des hooks de données : la fonction rend l'état, l'effet
 *            l'applique une fois.
 * ATTENTION — « Les plus suivis » compte les participations PUBLIQUES (`event_public_stats`) : une
 *            date posée pour soi ou ses amis ne se compte pas. « Pas encore dans mon calendrier »
 *            (?libre) filtre après la limite de la requête. Repérer une date, c'est la poser en
 *            « Intéressé ».
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { todayIso } from '@/lib/dates'
import {
  EVENT_COLUMNS,
  countBeyond,
  eventsInWindow,
  searchEvents,
  searchPastEvents,
  toSearchEvent,
  type EventRow,
  type SearchEvent,
  type SearchQuery,
} from '@/lib/event-search'
import { exhibitorsQuery } from '@/lib/exhibitor-search'
import { locatePlace } from '@/lib/geocode'
import {
  FREE_MONTHS,
  PAST,
  beyondWindow,
  mostFollowed,
  searchPattern,
  type Horizon,
} from '@/lib/explorer'
import { fetchFriendsByEvent, type GoingFriend } from '@/lib/friends'
import { fetchScouts, type Scout } from '@/lib/scouts'
import { must, supabase } from '@/lib/supabase'
import type { ParticipationStatus } from '@/types/database'

/** Connecté : sans borne en Pro, 6 mois en gratuit. */
const horizonOf = (pro: boolean): Horizon => (pro ? null : FREE_MONTHS)

const ROW_LIMIT = 12
const TOP_LIMIT = 10
/** Le mur entier tient en une requête : une trentaine de dates à venir en décembre 2026. */
const WALL_LIMIT = 300
const LATER_LIMIT = 6
const SEARCH_LIMIT = 60
export interface ExploreEvent extends SearchEvent {
  friends: GoingFriend[]
  myStatus: ParticipationStatus | null
}

export interface Exhibitor {
  actorId: string
  slug: string
  name: string
  avatarUrl: string | null
  craft: string | null
  place: string | null
  following: boolean
}

export interface ExplorerQuery extends SearchQuery {
  /** Les km autour du lieu (?rayon), `null` : le lieu sur le texte seul. */
  rayon: number | null
  /** Le mois de la frise de l'accueil (?mois=2027-03), `null` : tout l'horizon. */
  mois: string | null
  /** « Pas encore dans mon calendrier » (?libre) : seulement les dates où je n'ai rien posé. */
  libre: boolean
}

export interface ExplorerData {
  /** L'accueil : tous les festivals de la fenêtre, par date ; les rangées par univers s'y taillent. */
  wall: ExploreEvent[]
  top: ExploreEvent[]
  recent: ExploreEvent[]
  /** Tous les festivals publics à venir, sans horizon : le compteur sous la recherche. */
  total: number
  /** En gratuit : quelques affiches de ce que l'horizon cache, floutées sous l'encart. */
  later: SearchEvent[]
  scouts: Scout[]
  results: ExploreEvent[]
  /** Les festivals passés de la recherche, du plus récent au plus ancien. */
  past: ExploreEvent[]
  /** En gratuit : les festivals au-delà des 6 mois que la recherche ne montre pas. */
  hiddenCount: number
  exhibitors: Exhibitor[]
  loading: boolean
  /** Un autre mois se charge par-dessus le mur affiché. */
  refreshing: boolean
  error: string | null
}

/** La durée du fondu du mur : --duration-slow, dans explorer-home.css. */
const WALL_FADE_MS = 480

const EMPTY: ExplorerData = {
  wall: [],
  top: [],
  recent: [],
  total: 0,
  later: [],
  scouts: [],
  results: [],
  past: [],
  hiddenCount: 0,
  exhibitors: [],
  loading: true,
  refreshing: false,
  error: null,
}

/** Les amis présents et ma propre position sur chaque date, en deux requêtes pour toutes. */
async function enrich(
  rows: EventRow[],
  viewerId: string,
  today: Date,
  libre: boolean,
): Promise<ExploreEvent[]> {
  if (rows.length === 0) return []
  const ids = rows.map((row) => row.id)
  const [friendsByEvent, mine] = await Promise.all([
    fetchFriendsByEvent(viewerId, ids),
    supabase
      .from('participations')
      .select('event_id, status')
      .eq('actor_id', viewerId)
      .in('event_id', ids),
  ])
  const statusByEvent = new Map(must(mine).map((row) => [row.event_id, row.status]))
  const events = rows.map((row) => ({
    ...toSearchEvent(row, today),
    friends: friendsByEvent.get(row.id) ?? [],
    myStatus: statusByEvent.get(row.id) ?? null,
  }))
  return libre ? events.filter((event) => event.myStatus === null) : events
}

async function loadHome(query: ExplorerQuery, viewerId: string, today: Date, pro: boolean) {
  const beyond = pro ? null : beyondWindow(null, today, FREE_MONTHS)
  const [wallRows, stats, total, laterRows, scouts] = await Promise.all([
    eventsInWindow({ ...query, quand: query.mois }, today, horizonOf(pro))
      .order('start_date', { ascending: true })
      .order('id', { ascending: true })
      .limit(WALL_LIMIT),
    supabase.rpc('event_public_stats'),
    supabase
      .from('events')
      .select('id', { count: 'exact', head: true })
      .eq('is_private', false)
      .gte('end_date', todayIso(today)),
    beyond
      ? supabase
          .from('events')
          .select(EVENT_COLUMNS)
          .eq('is_private', false)
          .gte('start_date', todayIso(beyond.from))
          .lt('start_date', todayIso(beyond.to))
          .order('start_date', { ascending: true })
          .limit(LATER_LIMIT)
      : Promise.resolve({ data: [], error: null }),
    fetchScouts(today),
  ])
  if (total.error) throw new Error(total.error.message)
  const rows = must(wallRows)
  const wall = await enrich(rows, viewerId, today, query.libre)
  const byId = new Map(wall.map((event) => [event.id, event]))
  const followers = new Map(
    must(stats).map((row) => [row.event_id, row.interested + row.registered]),
  )
  const recent = [...rows]
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .flatMap((row) => byId.get(row.id) ?? [])
    .slice(0, ROW_LIMIT)
  return {
    wall,
    // « Les plus suivis » ne vit que sur « Tout ». Vide avec les données d'un mois, la rangée part
    // avec le fondu du mur, pas au clic.
    top: query.mois ? [] : mostFollowed(wall, followers, TOP_LIMIT),
    recent,
    total: total.count ?? 0,
    later: must(laterRows).map((row) => toSearchEvent(row, today)),
    scouts,
  }
}

async function loadSearch(query: ExplorerQuery, viewerId: string, today: Date, pro: boolean) {
  const words = searchPattern(query.q)
  const place = searchPattern(query.ou)

  const onlyPast = query.quand === PAST

  const entities = exhibitorsQuery(words, place, viewerId)

  const [eventRows, pastRows, entityRows, follows] = await Promise.all([
    onlyPast
      ? Promise.resolve({ data: [], error: null })
      : searchEvents(query, today, horizonOf(pro))
          .order('start_date', { ascending: true })
          .limit(SEARCH_LIMIT),
    // Les passés répondent à un mot ou un lieu ; « Quand » seul (un mois, une période) n'en veut pas.
    onlyPast || words || place
      ? searchPastEvents(query, today).order('start_date', { ascending: false }).limit(SEARCH_LIMIT)
      : Promise.resolve({ data: [], error: null }),
    words || place
      ? entities.order('brand_name', { ascending: true }).limit(SEARCH_LIMIT)
      : Promise.resolve({ data: [], error: null }),
    supabase.from('follows').select('following_actor').eq('follower_actor', viewerId),
  ])
  const followed = new Set(must(follows).map((row) => row.following_actor))

  const exhibitors = must(entityRows).flatMap((row) =>
    row.public_slug
      ? [
          {
            actorId: row.actor_id,
            slug: row.public_slug,
            name: row.brand_name,
            avatarUrl: row.avatar_url,
            craft: row.craft_type,
            place: row.city ? `${row.city}${row.department ? ` (${row.department})` : ''}` : null,
            following: followed.has(row.actor_id),
          },
        ]
      : [],
  )
  const [results, past] = await Promise.all([
    enrich(must(eventRows), viewerId, today, query.libre),
    enrich(must(pastRows), viewerId, today, query.libre),
  ])
  return { results, past, exhibitors }
}

export function useExplorer(
  query: ExplorerQuery,
  viewerId: string | null | undefined,
  pro: boolean,
) {
  const [state, setState] = useState<ExplorerData>(EMPTY)
  // « Quand » seul ouvre aussi la liste, par date (retour bêta, Uriel, 05/11/2026) ; sans choix,
  // l'adresse n'a pas de `quand` et l'accueil garde ses rangées.
  // Une catégorie aussi : la tuile d'un univers ouvre sa liste, et retirer le tag ramène à l'accueil.
  const searching =
    query.q.trim() !== '' || query.ou.trim() !== '' || query.quand !== null || query.tags.length > 0
  const { q, ou, quand, rayon, mois, libre } = query
  // Une valeur simple en dépendance : la liste `tags` est recréée à chaque rendu de la page.
  const tagKey = query.tags.join('|')
  const shownMode = useRef<boolean | null>(null)

  useEffect(() => {
    if (!viewerId) return
    let cancelled = false
    const tags = tagKey ? tagKey.split('|') : []
    async function run(viewer: string) {
      // Dans le même mode (un autre mois), l'écran reste en place jusqu'aux nouvelles affiches :
      // sans « Chargement… », la page ne se vide pas et le défilement ne saute pas.
      const sameMode = shownMode.current === searching
      setState((s) => ({ ...s, loading: !sameMode, refreshing: sameMode, error: null }))
      // Le mur s'efface en entier avant que les nouvelles affiches arrivent, sinon il clignote.
      const fadedOut =
        sameMode && !searching ? new Promise((done) => setTimeout(done, WALL_FADE_MS)) : null
      let next: ExplorerData
      try {
        const today = new Date()
        // Un lieu que la BAN ne trouve pas garde la recherche sur le texte : jamais un écran vide.
        const center = rayon && ou.trim() ? await locatePlace(ou) : null
        const zone = center && rayon ? { ...center, km: rayon } : null
        const current: ExplorerQuery = { q, ou, quand, tags, rayon, zone, mois, libre }
        const [found, hiddenCount] = await Promise.all([
          searching
            ? loadSearch(current, viewer, today, pro)
            : loadHome(current, viewer, today, pro),
          // À l'accueil, l'encart parle de tout ce que l'horizon cache, quel que soit le mois choisi.
          pro
            ? Promise.resolve(0)
            : countBeyond(searching ? current : { ...current, quand: null }, today, FREE_MONTHS),
        ])
        next = { ...EMPTY, ...found, hiddenCount, loading: false }
      } catch {
        next = { ...EMPTY, loading: false, error: 'Les festivals n’ont pas pu être chargés.' }
      }
      await fadedOut
      if (cancelled) return
      shownMode.current = searching
      setState(next)
    }

    void run(viewerId)
    return () => {
      cancelled = true
    }
  }, [viewerId, pro, searching, q, ou, quand, rayon, mois, libre, tagKey])

  /** Repérer une date (« Intéressé ») ou la retirer. Une date déjà engagée ne se touche pas ici. */
  const toggleMark = useCallback(
    async (event: ExploreEvent) => {
      if (!viewerId || (event.myStatus !== null && event.myStatus !== 'interesse')) return
      const marking = event.myStatus === null
      const apply = (status: ParticipationStatus | null) => {
        const swap = (list: ExploreEvent[]) =>
          list.map((item) => (item.id === event.id ? { ...item, myStatus: status } : item))
        setState((s) => ({
          ...s,
          results: swap(s.results),
          past: swap(s.past),
        }))
      }
      apply(marking ? 'interesse' : null)
      const response = marking
        ? await supabase
            .from('participations')
            .upsert(
              { actor_id: viewerId, event_id: event.id, status: 'interesse' },
              { onConflict: 'actor_id,event_id' },
            )
        : await supabase
            .from('participations')
            .delete()
            .eq('actor_id', viewerId)
            .eq('event_id', event.id)
      if (response.error) apply(event.myStatus)
    },
    [viewerId],
  )

  /** Suivre un exposant trouvé, ou ne plus le suivre. */
  const toggleFollow = useCallback(
    async (exhibitor: Exhibitor) => {
      if (!viewerId) return
      const set = (following: boolean) => {
        setState((s) => ({
          ...s,
          exhibitors: s.exhibitors.map((item) =>
            item.actorId === exhibitor.actorId ? { ...item, following } : item,
          ),
        }))
      }
      set(!exhibitor.following)
      const response = exhibitor.following
        ? await supabase
            .from('follows')
            .delete()
            .eq('follower_actor', viewerId)
            .eq('following_actor', exhibitor.actorId)
        : await supabase
            .from('follows')
            .insert({ follower_actor: viewerId, following_actor: exhibitor.actorId })
      if (response.error) set(exhibitor.following)
    },
    [viewerId],
  )

  return { ...state, searching, toggleMark, toggleFollow }
}
