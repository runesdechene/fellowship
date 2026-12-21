/**
 * QUOI     — charge les dates de l'acteur actif : à venir (et par mois), leurs dossiers, le dernier
 *            bilan vide.
 * POURQUOI — le copilote en tire ses notes : participations, amis présents, registre des bilans
 *            (event_ledger_entries). Hérité du tableau de bord, que le copilote remplace (20/12/2026).
 * ATTENTION — les montants viennent de event_ledger_entries (et, déchiffrés avec la clé de
 *            lib/revenue-key.tsx, de report_secrets), jamais des colonnes mortes de
 *            event_reports ; une date aux recettes verrouillées est `masked` (montants incomplets) ; les dates passent par lib/dates.ts, les sommes par lib/money.ts.
 */
import { useEffect, useRef, useState } from 'react'
import { must, supabase } from '@/lib/supabase'
import {
  daysUntil,
  monthKey,
  monthsWindow,
  parseSqlDate,
  todayIso,
  type MonthSlot,
} from '@/lib/dates'
import {
  CONFIRMED_STATUSES,
  PROGRAMMED_STATUSES,
  fetchFriendsByEvent,
  type Friend,
  type GoingFriend,
} from '@/lib/friends'
import { dossierView, type DossierInput, type DossierView } from '@/lib/dossiers'
import { ledgerProfit, ledgerRevenue } from '@/lib/money'
import { useRevenueKey } from '@/lib/revenue-key'
import { isFilled, type ReportLine } from '@/lib/reports'
import { loadSecrets, withSecret } from '@/features/reports/secretRevenue'
import type { EventRow, ParticipationStatus } from '@/types/database'

export type { Friend }

export interface DashboardDate {
  participationId: string
  status: ParticipationStatus
  paymentStatus: string | null
  paymentOrientation: string
  confirmed: boolean
  event: EventRow
  startDate: Date
  daysAway: number
  friends: GoingFriend[]
}

/** Une ligne de « Mes dossiers » : une date à venir, son dossier et son paiement. */
export interface Dossier {
  participationId: string
  /** Vers où mène la ligne : la fiche de l'événement. */
  eventId: string
  name: string
  imageUrl: string | null
  tags: string[] | null
  startDate: Date
  endDate: Date
  /** Ce que la base en dit, pour qui a besoin des montants (le copilote). */
  input: DossierInput
  view: DossierView
}

/** Un mois de la frise de saison, et ses dates prévues. */
export interface MonthBucket extends MonthSlot {
  count: number
}

/** Une date passée, avec son bilan s'il a été rempli. */
export interface DashboardReport {
  eventId: string
  name: string
  imageUrl: string | null
  tags: string[] | null
  date: Date
  /** Somme des entrants. null tant qu'aucune ligne de registre n'existe. */
  revenue: number | null
  /** Entrants − sortants. null tant qu'aucune ligne de registre n'existe. */
  net: number | null
  /** Recettes chiffrées et verrouillées : revenue et net sont incomplets, à ne pas afficher. */
  masked: boolean
}

interface DashboardData {
  /** Les douze mois à venir, mois en cours compris. */
  months: MonthBucket[]
  next: DashboardDate | null
  /** Les dates suivantes, après la prochaine. */
  upcoming: DashboardDate[]
  /** Toutes les dates à venir, avec leur dossier et leur paiement. */
  dossiers: Dossier[]
  /**
   * La date passée la plus récente dont le bilan n'a pas été rempli — celle
   * que la bande d'action met en avant. null s'il n'y en a aucune.
   */
  pendingReport: DashboardReport | null
  loading: boolean
  error: string | null
}

const EMPTY: DashboardData = {
  months: [],
  next: null,
  upcoming: [],
  dossiers: [],
  pendingReport: null,
  loading: true,
  error: null,
}

/**
 * « Mes dossiers » : chaque date à venir avec son dossier et son paiement. Le montant vient de LA
 * ligne d'emplacement (ou de cachet) du registre — jamais d'une somme, qui mélangerait la dette
 * et les frais.
 */
/** Le dossier privé d'une date (participation_dossiers) : ce que la fiche y a noté. */
interface PrivateDossier {
  deposit_amount: number | null
  balance_due_on: string | null
}

/** Le prix du stand de chaque date, saisi dans le suivi. */
async function fetchStandAmounts(
  actorId: string,
  eventIds: string[],
): Promise<Map<string, number | null>> {
  if (eventIds.length === 0) return new Map()
  const standRows = must(
    await supabase
      .from('event_ledger_entries')
      .select('event_id, amount')
      .eq('actor_id', actorId)
      .eq('source', 'stepper')
      .in('event_id', eventIds),
  )
  return new Map(standRows.map((row) => [row.event_id, row.amount]))
}

function buildDossiers(
  dates: DashboardDate[],
  privateByEvent: Map<string, PrivateDossier>,
  amountByEvent: Map<string, number | null>,
): Dossier[] {
  return dates.map((date) => {
    const amount = amountByEvent.get(date.event.id)
    const input: DossierInput = {
      status: date.status,
      paymentStatus: date.paymentStatus,
      orientation: date.paymentOrientation,
      amount: typeof amount === 'number' && amount > 0 ? amount : null,
      depositAmount: privateByEvent.get(date.event.id)?.deposit_amount ?? null,
      balanceDueOn: privateByEvent.get(date.event.id)?.balance_due_on ?? null,
    }
    return {
      participationId: date.participationId,
      eventId: date.event.id,
      name: date.event.name,
      imageUrl: date.event.image_url,
      tags: date.event.tags,
      startDate: date.startDate,
      endDate: parseSqlDate(date.event.end_date),
      input,
      view: dossierView(input),
    }
  })
}

/**
 * Les dates passées de l'ANNÉE EN COURS, chacune accompagnée de son bilan
 * s'il existe. Une date sans bilan reste dans la liste : c'est justement
 * celle qu'il faut remplir, et elle a sa propre carte.
 * Les années précédentes vivent dans Mes bilans (/bilans).
 */
async function fetchReports(
  actorId: string,
  todaySql: string,
  key: CryptoKey | null,
): Promise<DashboardReport | null> {
  const yearStart = `${todaySql.slice(0, 4)}-01-01`

  const pastRows = must(
    await supabase
      .from('participations')
      .select('event_id, events!inner(id, name, image_url, tags, start_date, end_date)')
      .eq('actor_id', actorId)
      .in('status', CONFIRMED_STATUSES)
      .gte('events.end_date', yearStart)
      .lt('events.end_date', todaySql),
  )

  const past = pastRows
    .map((row) => row.events)
    .sort((a, b) => b.end_date.localeCompare(a.end_date))

  if (past.length === 0) return null

  const secrets = await loadSecrets(
    actorId,
    past.map((event) => event.id),
    key,
  )
  const ledgerRows = must(
    await supabase
      .from('event_ledger_entries')
      .select('event_id, amount, direction, source')
      .eq('actor_id', actorId)
      .in(
        'event_id',
        past.map((event) => event.id),
      ),
  )

  const linesByEvent = ledgerRows.reduce((map, line) => {
    const list = map.get(line.event_id) ?? []
    list.push({ amount: line.amount, direction: line.direction, source: line.source })
    map.set(line.event_id, list)
    return map
  }, new Map<string, ReportLine[]>())

  // Les lignes d'une date, recettes déchiffrées comprises, et si elle est remplie (même règle que
  // reportFigures : la ligne de Mon dossier seule ne fait pas un bilan).
  const merge = (eventId: string) => {
    const { lines, secret } = withSecret(linesByEvent.get(eventId) ?? [], secrets.get(eventId))
    return { lines, secret, filled: isFilled(lines) || secret !== 'none' }
  }
  const merged = past.map((event) => ({ event, ...merge(event.id) }))
  const reports = merged.map(({ event, lines, secret, filled }) => ({
    eventId: event.id,
    name: event.name,
    imageUrl: event.image_url,
    tags: event.tags,
    date: parseSqlDate(event.start_date),
    revenue: filled ? ledgerRevenue(lines) : null,
    net: filled ? ledgerProfit(lines) : null,
    masked: secret === 'masked',
  }))

  // `past` est trié du plus récent au plus ancien : le premier bilan vide
  // trouvé est donc bien le plus récent.
  return reports.find((report) => report.net === null) ?? null
}

/**
 * Charge tout le tableau de bord d'un acteur : une requête principale (participations et
 * événements), puis les amis présents, les bilans et ce qui reste à régler. Lève l'erreur de la
 * première requête qui échoue (must).
 */
async function loadDashboard(
  actorId: string,
  today: Date,
  key: CryptoKey | null,
): Promise<DashboardData> {
  const todaySql = todayIso(today)
  // Les bilans ne dépendent pas des dates : ils partent tout de suite, au lieu d'attendre trois
  // allers-retours de plus (le copilote mettait des secondes à s'afficher, 21/12/2026).
  const reports = fetchReports(actorId, todaySql, key)
  const rows = must(
    await supabase
      .from('participations')
      .select('id, status, payment_status, payment_orientation, event_id, events!inner(*)')
      .eq('actor_id', actorId)
      .in('status', PROGRAMMED_STATUSES)
      .gte('events.end_date', todaySql),
  )

  const eventIds = rows.map((row) => row.event_id)
  const [friendsByEvent, privateRows, amountByEvent] = await Promise.all([
    fetchFriendsByEvent(actorId, eventIds),
    supabase
      .from('participation_dossiers')
      .select('event_id, deposit_amount, balance_due_on')
      .eq('actor_id', actorId),
    fetchStandAmounts(actorId, eventIds),
  ])
  const privateByEvent = new Map(must(privateRows).map((row) => [row.event_id, row]))

  const dates = rows
    .map<DashboardDate>((row) => {
      const startDate = parseSqlDate(row.events.start_date)
      return {
        participationId: row.id,
        status: row.status,
        paymentStatus: row.payment_status,
        paymentOrientation: row.payment_orientation,
        confirmed: CONFIRMED_STATUSES.includes(row.status),
        event: row.events,
        startDate,
        daysAway: daysUntil(startDate, today),
        friends: friendsByEvent.get(row.event_id) ?? [],
      }
    })
    .sort((a, b) => a.startDate.getTime() - b.startDate.getTime())

  const pendingReport = await reports
  const dossiers = buildDossiers(dates, privateByEvent, amountByEvent)

  const counts = new Map<string, number>()
  for (const date of dates) {
    const key = monthKey(date.startDate)
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }

  return {
    months: monthsWindow(12, today).map((slot) => ({ ...slot, count: counts.get(slot.key) ?? 0 })),
    next: dates[0] ?? null,
    upcoming: dates.slice(1, 4),
    dossiers,
    pendingReport,
    loading: false,
    error: null,
  }
}

/** Les dates de l'acteur actif, pour le copilote. */
/** Relu quand `when` change (l'adresse, pour la navigation), sans effacer l'écran affiché. */
export function useDashboard(actorId: string | null | undefined, when = ''): DashboardData {
  const { key, status } = useRevenueKey()
  const [state, setState] = useState<DashboardData>(EMPTY)
  const loadedFor = useRef<string | null>(null)
  const runs = useRef(0)
  const shownFor = useRef<string | null>(null)

  useEffect(() => {
    // Sans acteur, il n'y a rien à charger : l'état vide est dérivé plus bas,
    // pas posé ici — écrire dans le state depuis le corps d'un effet
    // déclencherait un rendu en cascade inutile.
    if (!actorId) return

    // Au lancement, la clé des recettes change d'état une ou deux fois pendant la lecture : un
    // chargement relancé n'annule plus le précédent, sinon rien ne s'affichait avant le dernier
    // (le copilote attendait plus d'une seconde de trop, 21/12/2026). Le premier résultat
    // s'affiche ; un plus ancien n'écrase jamais un plus récent ; un autre acteur ignore tout.
    async function run(currentActorId: string) {
      const mine = ++runs.current
      // Même acteur, clé seule changée : on garde l'écran affiché pendant le rechargement.
      if (loadedFor.current !== currentActorId) {
        setState((s) => ({ ...s, loading: true, error: null }))
        shownFor.current = null
      }
      loadedFor.current = currentActorId
      const apply = (next: DashboardData) => {
        if (loadedFor.current !== currentActorId) return
        if (mine !== runs.current && shownFor.current === currentActorId) return
        shownFor.current = currentActorId
        setState(next)
      }
      // Une seule interception : quelle que soit la requête qui échoue, l'écran dit « erreur »
      // plutôt que d'afficher un tableau de bord vide présenté pour vrai.
      try {
        apply(await loadDashboard(currentActorId, new Date(), key))
      } catch (reason) {
        apply({
          ...EMPTY,
          loading: false,
          error: reason instanceof Error ? reason.message : String(reason),
        })
      }
    }

    void run(actorId)
  }, [actorId, key, status, when])

  return actorId ? state : { ...EMPTY, loading: false }
}
