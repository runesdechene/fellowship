/**
 * QUOI     — la pile de notes de l'acteur actif, et ce qui se passe quand il répond : agir, mener à
 *            l'écran, remettre à plus tard, annuler.
 * POURQUOI — le tableau de bord et le réseau sont déjà chargés par leurs hooks ; seuls s'ajoutent
 *            ici les festivals repérés dont la candidature est ouverte, et les suggestions.
 * ATTENTION — une réponse retire la note tout de suite ; si l'écriture échoue, elle revient. La
 *            pile n'est « vide » que lorsque tout est lu : jamais « Tout est en ordre » trop tôt.
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNetwork } from '@/features/community/useNetwork'
import { useDashboard } from '@/features/dashboard/useDashboard'
import { loadSuggestions, type ShownSuggestion } from '@/features/dashboard/useSuggestions'
import { useWrite } from '@/features/discussions/useWrite'
import { useAuth } from '@/lib/auth'
import { buildNotes, type CopilotSources, type Note } from '@/lib/copilot'
import { readSnoozed, snooze } from '@/lib/copilot-memory'
import { addDays, todayIso } from '@/lib/dates'
import { eventPath } from '@/lib/event-path'
import { useTransitionNavigate } from '@/lib/navigation'
import { must, supabase } from '@/lib/supabase'
import { usePlan } from '@/lib/usePlan'
import {
  dismissSuggestion,
  followFriend,
  markInterested,
  markPaid,
  type Undo,
} from './copilotAnswers'

const LATER_DAYS = 3
/** « Je pars seul » vaut pour cette date : la note ne revient pas avant qu'elle soit passée. */
const ROAD_DAYS = 120

interface Extra {
  actorId: string
  marked: CopilotSources['marked']
  suggestions: ShownSuggestion[]
  failed: boolean
}

async function loadExtra(actorId: string): Promise<Extra> {
  const [response, found] = await Promise.all([
    supabase
      .from('participations')
      .select('events!inner(id, name, image_url, tags, registration_deadline)')
      .eq('actor_id', actorId)
      .eq('status', 'interesse')
      .gte('events.registration_deadline', todayIso()),
    loadSuggestions(actorId),
  ])
  const marked = must(response).flatMap(({ events: event }) =>
    event.registration_deadline
      ? [
          {
            id: event.id,
            name: event.name,
            imageUrl: event.image_url,
            tags: event.tags,
            deadline: event.registration_deadline,
          },
        ]
      : [],
  )
  return { actorId, marked, suggestions: found?.items ?? [], failed: false }
}

/** Le mot qui suit une réponse ; sans `undo`, il ne s'annule pas (une écriture ratée). */
interface Said {
  text: string
  undo: (() => void) | null
}

export function useCopilot() {
  const { actor, person } = useAuth()
  const actorId = actor?.id
  const { conquerant } = usePlan()
  const dashboard = useDashboard(actorId)
  const { network, failed: networkFailed } = useNetwork()
  const go = useTransitionNavigate()
  const { write } = useWrite()
  const [extra, setExtra] = useState<Extra | null>(null)
  const [answered, setAnswered] = useState<ReadonlySet<string>>(new Set())
  const [said, setSaid] = useState<Said | null>(null)
  const [settled, setSettled] = useState(0)
  const hush = useCallback(() => setSaid(null), [])

  useEffect(() => {
    if (!actorId) return
    let cancelled = false
    async function run(id: string) {
      let next: Extra
      try {
        next = await loadExtra(id)
      } catch {
        next = { actorId: id, marked: [], suggestions: [], failed: true }
      }
      if (cancelled) return
      setExtra(next)
    }
    void run(actorId)
    return () => {
      cancelled = true
    }
  }, [actorId])

  const current = extra?.actorId === actorId ? extra : null
  const ready = !dashboard.loading && current !== null && (network !== null || networkFailed)
  const failed = dashboard.error !== null || current?.failed === true

  const { dossiers, pendingReport, next, upcoming } = dashboard
  const notes = useMemo(() => {
    if (!actor || !current || !ready || failed) return []
    const snoozed = readSnoozed(actor.id)
    const report = conquerant ? pendingReport : null
    return buildNotes(
      {
        dossiers: dossiers.map(({ eventId, name, imageUrl, tags, input }) => ({
          id: eventId,
          name,
          imageUrl,
          tags,
          input,
        })),
        marked: current.marked,
        requests: network?.requests ?? [],
        pendingReport: report && {
          id: report.eventId,
          name: report.name,
          imageUrl: report.imageUrl,
          tags: report.tags,
        },
        dates: (next ? [next, ...upcoming] : []).map((date) => ({
          event: {
            id: date.event.id,
            name: date.event.name,
            imageUrl: date.event.image_url,
            tags: date.event.tags,
          },
          confirmed: date.confirmed,
          daysAway: date.daysAway,
          friends: date.friends,
        })),
        suggestions: current.suggestions,
      },
      { id: actor.id, name: actor.label, avatarUrl: actor.avatarUrl },
      new Date(),
    ).filter((note) => !answered.has(note.id) && !(note.id in snoozed))
  }, [
    actor,
    answered,
    conquerant,
    current,
    dossiers,
    failed,
    network,
    next,
    pendingReport,
    ready,
    upcoming,
  ])

  function bringBack(id: string) {
    setAnswered((ids) => new Set([...ids].filter((other) => other !== id)))
  }

  /** La note part, l'écriture suit. « Annuler » attend qu'elle soit finie avant de la défaire. */
  function settle(note: Note, text: string, act: () => Promise<Undo>) {
    const failedWrite = { text: 'Pas enregistré, réessaie.', undo: null }
    const written = act()
    written.catch(() => {
      bringBack(note.id)
      setSaid(failedWrite)
    })
    setAnswered((ids) => new Set([...ids, note.id]))
    setSaid({
      text,
      undo: () => {
        setSaid(null)
        written
          .then((undo) => undo())
          .then(
            () => bringBack(note.id),
            () => setSaid(failedWrite),
          )
      },
    })
  }

  function putOff(note: Note, days: number, text: string) {
    if (!actorId) return
    snooze(actorId, note.id, addDays(new Date(), days).getTime())
    settle(note, text, () =>
      Promise.resolve(() => {
        snooze(actorId, note.id, null)
        return Promise.resolve()
      }),
    )
  }

  /** Vrai si la tâche est réglée ici ; faux si la réponse mène à un autre écran. */
  function accept(note: Note): boolean {
    if (!actorId) return false
    const personId = person?.actor_id ?? null
    const eventId = note.event?.id ?? ''
    const face = note.faces.at(-1)
    switch (note.kind) {
      case 'payment': {
        const before = dossiers.find((dossier) => dossier.eventId === eventId)?.input.paymentStatus
        settle(note, 'C’est noté, payé.', () =>
          markPaid(actorId, eventId, personId, before ?? null),
        )
        break
      }
      case 'friend':
        if (!face) return false
        settle(note, 'Vous êtes amis.', () => followFriend(actorId, face.id))
        break
      case 'suggestion':
        settle(note, 'Ajouté à tes festivals repérés.', () =>
          markInterested(actorId, eventId, personId),
        )
        break
      case 'apply':
        go(`${eventPath(eventId)}?candidater`)
        return false
      case 'report':
        go(`/bilans/${eventId}`)
        return false
      case 'road':
        if (face) void write(face.id, eventId)
        return false
    }
    setSettled((count) => count + 1)
    return true
  }

  function refuse(note: Note) {
    if (!actorId) return
    const eventId = note.event?.id ?? ''
    if (note.kind === 'suggestion')
      settle(note, 'C’est noté.', () => dismissSuggestion(actorId, eventId))
    else if (note.kind === 'road') putOff(note, ROAD_DAYS, 'C’est noté.')
    else putOff(note, LATER_DAYS, 'À dans 3 jours.')
  }

  return { notes, ready, failed, said, hush, settled, accept, refuse }
}
