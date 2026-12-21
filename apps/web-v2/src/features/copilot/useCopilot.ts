/**
 * QUOI     — la pile de notes de l'acteur actif, et ce qui se passe quand il répond : agir, mener à
 *            l'écran, remettre à plus tard, annuler.
 * POURQUOI — le tableau de bord et le réseau sont déjà chargés par leurs hooks ; seuls s'ajoutent
 *            ici les festivals repérés dont la candidature est ouverte, les suggestions, et les
 *            nouvelles du réseau : les festivals ajoutés depuis peu dans mes catégories, et les
 *            comptes que je connais peut-être (Uriel, 21/12/2026 : Lowe remplace « Ça bouge »).
 * ATTENTION — une réponse retire la note tout de suite ; si l'écriture échoue, elle revient. La
 *            pile n'est « vide » que lorsque tout est lu : jamais « Tout est en ordre » trop tôt.
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNetwork } from '@/features/community/useNetwork'
import { useWrite } from '@/features/discussions/useWrite'
import { useAuth } from '@/lib/auth'
import { buildNotes, type CopilotSources, type Note } from '@/lib/copilot'
import { readFollowReason } from '@/lib/community'
import { silenced, type Answer, type AnswerKind } from '@/lib/copilot-memory'
import { readProfile, stillToAsk, withProfile, type CopilotProfile } from '@/lib/copilot-profile'
import { addDays, todayIso } from '@/lib/dates'
import { eventPath } from '@/lib/event-path'
import { useTransitionNavigate } from '@/lib/navigation'
import { must, supabase } from '@/lib/supabase'
import { usePlan } from '@/lib/usePlan'
import {
  andRemember,
  dismissSuggestion,
  followFriend,
  markInterested,
  markPaid,
  remember,
  type Undo,
} from './copilotAnswers'
import { useDashboard } from './useDashboard'
import { loadSuggestions, type ShownSuggestion } from './useSuggestions'

const LATER_DAYS = 3
/** « Pas pour moi » sur un compte : il ne revient pas avant deux mois. */
const MEET_DAYS = 60
/** Un festival reste « nouveau » un mois. */
const FRESH_DAYS = 30
const FRESH_SHOWN = 2
/** « Je pars seul » vaut pour cette date : la note ne revient pas avant qu'elle soit passée. */
const ROAD_DAYS = 120

interface Extra {
  actorId: string
  marked: CopilotSources['marked']
  suggestions: ShownSuggestion[]
  fresh: CopilotSources['fresh']
  toFollow: CopilotSources['toFollow']
  answers: Answer[]
  profile: CopilotProfile | null
  failed: boolean
}

/** Les festivals publics ajoutés depuis peu, dans les catégories de mes dates, que je n'ai ni posés ni écartés. */
async function loadFresh(actorId: string): Promise<CopilotSources['fresh']> {
  const [mine, dismissed] = await Promise.all([
    supabase.from('participations').select('event_id, events!inner(tags)').eq('actor_id', actorId),
    supabase.from('suggestion_dismissals').select('event_id').eq('actor_id', actorId),
  ])
  const known = new Set([...must(mine), ...must(dismissed)].map((row) => row.event_id))
  const tags = [...new Set(must(mine).flatMap((row) => row.events.tags ?? []))]
  if (tags.length === 0) return []
  const response = await supabase
    .from('events')
    .select('id, name, image_url, tags, start_date, end_date')
    .eq('is_private', false)
    .gte('created_at', addDays(new Date(), -FRESH_DAYS).toISOString())
    .gte('start_date', todayIso())
    .overlaps('tags', tags)
    .order('created_at', { ascending: false })
    .limit(FRESH_SHOWN + known.size)
  return must(response)
    .filter((event) => !known.has(event.id))
    .slice(0, FRESH_SHOWN)
    .map((event) => ({
      id: event.id,
      name: event.name,
      imageUrl: event.image_url,
      tags: event.tags,
      startDate: event.start_date,
      endDate: event.end_date,
    }))
}

async function loadToFollow(actorId: string): Promise<CopilotSources['toFollow']> {
  const rows = must(await supabase.rpc('accounts_to_follow', { p_actor: actorId }))
  return rows.flatMap((row) => {
    const reason = readFollowReason(row.reason)
    return reason ? [{ id: row.id, name: row.name, avatarUrl: row.avatar, reason }] : []
  })
}

async function loadExtra(actorId: string): Promise<Extra> {
  const [response, found, fresh, toFollow, answers, profile] = await Promise.all([
    supabase
      .from('participations')
      .select('events!inner(id, name, image_url, tags, registration_deadline)')
      .eq('actor_id', actorId)
      .eq('status', 'interesse')
      .gte('events.registration_deadline', todayIso()),
    loadSuggestions(actorId),
    loadFresh(actorId),
    loadToFollow(actorId),
    supabase
      .from('copilot_answers')
      .select('note_id, answer, until, answered_at')
      .eq('actor_id', actorId),
    supabase
      .from('copilot_profiles')
      .select('profile, updated_at')
      .eq('actor_id', actorId)
      .maybeSingle(),
  ])
  const written = must(profile)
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
  return {
    actorId,
    marked,
    suggestions: found?.items ?? [],
    fresh,
    toFollow,
    answers: must(answers).map((row) => ({
      noteId: row.note_id,
      answer: row.answer,
      until: row.until,
      answeredAt: row.answered_at,
    })),
    profile: written && readProfile(written.profile, written.updated_at, new Date()),
    failed: false,
  }
}

/** Le mot qui suit une réponse ; sans `undo`, il ne s'annule pas (une écriture ratée). */
interface Said {
  text: string
  undo: (() => void) | null
}

/** `when` : relu à chaque changement d'adresse, comme les autres pastilles de la coquille. */
export function useCopilot(when = '') {
  const { actor, person } = useAuth()
  const actorId = actor?.id
  const { conquerant } = usePlan()
  const dashboard = useDashboard(actorId, when)
  const { network, failed: networkFailed } = useNetwork(when)
  const go = useTransitionNavigate()
  const { write } = useWrite()
  const [extra, setExtra] = useState<Extra | null>(null)
  const [answered, setAnswered] = useState<ReadonlySet<string>>(new Set())
  const [said, setSaid] = useState<Said | null>(null)
  const [settled, setSettled] = useState(0)
  const hush = useCallback(() => setSaid(null), [])
  // Une autre casquette repart de zéro : ni ses réponses ni son « Annuler » ne passent d'un compte à l'autre.
  const [answeredFor, setAnsweredFor] = useState(actorId)
  if (answeredFor !== actorId) {
    setAnsweredFor(actorId)
    setAnswered(new Set())
    setSaid(null)
  }

  useEffect(() => {
    if (!actorId) return
    let cancelled = false
    async function run(id: string) {
      let next: Extra
      try {
        next = await loadExtra(id)
      } catch {
        next = {
          actorId: id,
          marked: [],
          suggestions: [],
          fresh: [],
          toFollow: [],
          answers: [],
          profile: null,
          failed: true,
        }
      }
      if (cancelled) return
      setExtra(next)
    }
    void run(actorId)
    return () => {
      cancelled = true
    }
  }, [actorId, when])

  const current = extra?.actorId === actorId ? extra : null
  const ready = !dashboard.loading && current !== null && (network !== null || networkFailed)
  const failed = dashboard.error !== null || current?.failed === true

  const { dossiers, pendingReport, next, upcoming } = dashboard
  const notes = useMemo(() => {
    if (!actor || !current || !ready || failed) return []
    const quiet = silenced(current.answers, new Date())
    const metSomeone = [...answered].some((id) => id.startsWith('meet:'))
    const report = conquerant ? pendingReport : null
    const built = withProfile(
      buildNotes(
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
          fresh: current.fresh,
          toFollow: current.toFollow,
          tastes: stillToAsk(current.profile, current.answers),
        },
        { id: actor.id, name: actor.label, avatarUrl: actor.avatarUrl },
        new Date(),
      ),
      current.profile && {
        ...current.profile,
        // Un « Plus maintenant » compte dès la visite suivante, sans attendre la routine du matin.
        avoids: [
          ...current.profile.avoids,
          ...current.profile.ask
            .filter((c) =>
              current.answers.some((a) => a.noteId === `taste:${c.slug}` && a.answer === 'no'),
            )
            .flatMap((c) => [c.slug, c.name]),
        ],
      },
    )
    return (
      built
        .filter((note) => !answered.has(note.id) && !quiet.has(note.id))
        // Un seul compte à connaître par visite, même après une réponse : pas de défilé de profils.
        .filter(
          (note, index, all) =>
            note.kind !== 'meet' ||
            (!metSomeone && all.findIndex((other) => other.kind === 'meet') === index),
        )
        // Une seule route à la fois : un refus fait passer à l'ami suivant.
        .filter(
          (note, index, all) =>
            note.kind !== 'road' || all.findIndex((other) => other.kind === 'road') === index,
        )
    )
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

  /** La note se tait jusqu'au jour dit ; Lowe s'en souvient sur tous les appareils. */
  function putOff(note: Note, answer: AnswerKind, days: number, text: string) {
    if (!actorId) return
    settle(note, text, () => remember(actorId, note, answer, addDays(new Date(), days)))
  }

  /** Vrai si la tâche est réglée ici ; faux si la réponse mène à un autre écran. */
  function accept(note: Note): boolean {
    if (!actorId) return false
    const personId = person?.actor_id ?? null
    const eventId = note.event?.id ?? ''
    const face = note.faces.at(-1)
    /** L'action, puis le « oui » retenu pour le profil : « Annuler » défait les deux. */
    const yes = (act: () => Promise<Undo>) => () =>
      andRemember(act(), () => remember(actorId, note, 'yes', null))
    // Mener à un autre écran ne tait pas la note ; le « oui » ne sert qu'au profil, sans bloquer.
    const noted = () => void remember(actorId, note, 'yes', null).catch(() => undefined)
    switch (note.kind) {
      case 'payment': {
        const before = dossiers.find((dossier) => dossier.eventId === eventId)?.input.paymentStatus
        settle(
          note,
          'C’est noté, payé.',
          yes(() => markPaid(actorId, eventId, personId, before ?? null)),
        )
        break
      }
      case 'friend':
        if (!face) return false
        settle(
          note,
          'Vous êtes amis.',
          yes(() => followFriend(actorId, face.id)),
        )
        break
      case 'meet':
        if (!face) return false
        settle(
          note,
          `Tu suis ${face.name}.`,
          yes(() => followFriend(actorId, face.id)),
        )
        break
      case 'taste':
        settle(note, 'C’est noté, je continue.', () => remember(actorId, note, 'yes', null))
        break
      case 'suggestion':
        settle(
          note,
          'Ajouté à tes festivals repérés.',
          yes(() => markInterested(actorId, eventId, personId)),
        )
        break
      case 'apply':
        noted()
        go(`${eventPath(eventId)}?candidater`)
        return false
      case 'report':
        noted()
        go(`/bilans/${eventId}`)
        return false
      case 'road': {
        noted()
        // Le premier visage est le mien ; les autres sont les amis, un seul ou tout le groupe.
        const friends = note.faces.slice(1).map((friend) => friend.id)
        if (friends.length > 1) void write(friends, eventId, note.event?.name ?? '')
        else if (face) void write(face.id, eventId)
        return false
      }
    }
    setSettled((count) => count + 1)
    return true
  }

  function refuse(note: Note) {
    if (!actorId) return
    const eventId = note.event?.id ?? ''
    if (note.kind === 'suggestion')
      settle(note, 'C’est noté.', () =>
        andRemember(dismissSuggestion(actorId, eventId), () => remember(actorId, note, 'no', null)),
      )
    else if (note.kind === 'taste')
      settle(note, 'Je ne t’en proposerai plus.', () => remember(actorId, note, 'no', null))
    else if (note.kind === 'road') putOff(note, 'no', ROAD_DAYS, 'C’est noté.')
    else if (note.kind === 'meet') putOff(note, 'no', MEET_DAYS, 'C’est noté.')
    else putOff(note, 'later', LATER_DAYS, 'À dans 3 jours.')
  }

  return { notes, months: dashboard.months, ready, failed, said, hush, settled, accept, refuse }
}
