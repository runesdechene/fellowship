/**
 * QUOI     — la pile de notes de l'acteur actif, et ce qui se passe quand il répond : agir, mener à
 *            l'écran, mettre de côté et ramener, annuler, et revenir sur un choix du dernier mois.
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
import { aboutNote, buildNotes, type CopilotSources, type Note } from '@/lib/copilot'
import {
  recentChoices,
  setAside,
  silenced,
  type Answer,
  type AnswerKind,
} from '@/lib/copilot-memory'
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
  forget,
  markInterested,
  markPaid,
  remember,
  undismiss,
  type Undo,
} from './copilotAnswers'
import { loadFresh, loadRefused, loadToFollow } from './copilotNews'
import { useDashboard } from './useDashboard'
import { loadSuggestions, type ShownSuggestion } from './useSuggestions'

/** « Plus tard » : la note revient au bout d'une semaine (Uriel, 21/12/2026). */
const LATER_DAYS = 7

const without = (ids: ReadonlySet<string>, id: string) =>
  new Set([...ids].filter((other) => other !== id))
/** « Pas pour moi » sur un compte : il ne revient pas avant deux mois. */
const MEET_DAYS = 60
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

async function loadExtra(actorId: string): Promise<Extra> {
  const [response, found, fresh, refused, toFollow, answers, profile] = await Promise.all([
    supabase
      .from('participations')
      .select('events!inner(id, name, image_url, tags, registration_deadline)')
      .eq('actor_id', actorId)
      .eq('status', 'interesse')
      .gte('events.registration_deadline', todayIso()),
    loadSuggestions(actorId),
    loadFresh(actorId),
    loadRefused(actorId),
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
    fresh: [...fresh, ...refused],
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
  // Mises de côté pendant cette visite, et ramenées dans la pile : la base suit, l'écran n'attend pas.
  const [putAside, setPutAside] = useState<ReadonlySet<string>>(new Set())
  const [recalled, setRecalled] = useState<ReadonlySet<string>>(new Set())
  // Les refus et mises de côté de cette visite : « Revenir sur un choix » les montre sans relire la base.
  const [told, setTold] = useState<Answer[]>([])
  const [said, setSaid] = useState<Said | null>(null)
  const [settled, setSettled] = useState(0)
  const hush = useCallback(() => setSaid(null), [])
  // Une autre casquette repart de zéro : ni ses réponses ni son « Annuler » ne passent d'un compte à l'autre.
  const [answeredFor, setAnsweredFor] = useState(actorId)
  if (answeredFor !== actorId) {
    setAnsweredFor(actorId)
    setAnswered(new Set())
    setPutAside(new Set())
    setRecalled(new Set())
    setTold([])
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
  const { notes, aside, choices } = useMemo(() => {
    if (!actor || !current || !ready || failed) return { notes: [], aside: [], choices: [] }
    const quiet = silenced(current.answers, new Date())
    const later = setAside(current.answers, new Date())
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
    const pile = built
      .filter((note) => !answered.has(note.id) && (!quiet.has(note.id) || recalled.has(note.id)))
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
      // Une note ramenée passe sur le dessus : c'est elle qu'on voulait.
      .sort((a, b) => Number(recalled.has(b.id)) - Number(recalled.has(a.id)))
    return {
      notes: pile,
      aside: built.filter(
        (note) => (later.has(note.id) || putAside.has(note.id)) && !recalled.has(note.id),
      ),
      choices: recentChoices(
        built.filter((note) => !recalled.has(note.id)),
        [...current.answers.filter((a) => !told.some((t) => t.noteId === a.noteId)), ...told],
        new Date(),
      ),
    }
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
    putAside,
    ready,
    recalled,
    told,
    upcoming,
  ])

  function bringBack(id: string) {
    setAnswered((ids) => without(ids, id))
    setPutAside((ids) => without(ids, id))
    setTold((list) => list.filter((answer) => answer.noteId !== id))
  }

  function tell(note: Note, answer: AnswerKind, until: Date | null) {
    const now = new Date().toISOString()
    const entry = { noteId: note.id, answer, until: until?.toISOString() ?? null, answeredAt: now }
    setTold((list) => [...list.filter((other) => other.noteId !== note.id), entry])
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
    const until = addDays(new Date(), days)
    tell(note, answer, until)
    settle(note, aboutNote(note, text), () => remember(actorId, note, answer, until))
  }

  /** La note sort de la pile quelques jours ; son fantôme reste dessous, prêt à revenir. */
  function later(note: Note) {
    setRecalled((ids) => without(ids, note.id))
    putOff(note, 'later', LATER_DAYS, 'Mise de côté pour 7 jours.')
    setPutAside((ids) => new Set([...ids, note.id]))
  }

  function recall(note: Note) {
    if (!actorId) return
    bringBack(note.id)
    setRecalled((ids) => new Set([...ids, note.id]))
    const undone =
      note.kind === 'suggestion' && note.event ? undismiss(actorId, note.event.id) : null
    Promise.all([forget(actorId, note.id), undone]).catch(() => {
      setRecalled((ids) => without(ids, note.id))
      setSaid({ text: 'Pas enregistré, réessaie.', undo: null })
    })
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
    // « Yggdrasil : pas intéressé. » : la gélule reprend le bouton touché (maquette du 21/12/2026).
    const said = aboutNote(note, `${note.no}.`)
    if (note.kind === 'suggestion' || note.kind === 'taste') tell(note, 'no', null)
    if (note.kind === 'suggestion')
      settle(note, said, () =>
        andRemember(dismissSuggestion(actorId, eventId), () => remember(actorId, note, 'no', null)),
      )
    else if (note.kind === 'taste') settle(note, said, () => remember(actorId, note, 'no', null))
    else if (note.kind === 'road') putOff(note, 'no', ROAD_DAYS, `${note.no}.`)
    else if (note.kind === 'meet') putOff(note, 'no', MEET_DAYS, `${note.no}.`)
    else later(note)
  }

  return {
    notes,
    aside,
    choices,
    months: dashboard.months,
    ready,
    failed,
    said,
    hush,
    settled,
    accept,
    refuse,
    later,
    recall,
  }
}
