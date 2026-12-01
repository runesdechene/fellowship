/**
 * QUOI     — le brouillon d'un événement en cours de création, ses étapes et ce qui bloque chacune.
 * POURQUOI — le brouillon est gardé dans le navigateur : quitter la page ne perd pas la saisie.
 * ATTENTION — l'affiche n'en fait pas partie (un fichier ne se range pas dans le stockage du
 *            navigateur, on ne fait pas croire qu'il est conservé).
 */
import { useCallback, useEffect, useState } from 'react'
import type { PlaceSuggestion } from '@/lib/geocode'

/**
 * Le brouillon d'un événement en cours de création.
 * L'affiche n'en fait PAS partie : un fichier ne se range pas dans le
 * stockage du navigateur, et on ne veut pas faire croire qu'il est conservé.
 */
export interface EventDraft {
  name: string
  isPrivate: boolean
  address: string
  city: string
  department: string
  startDate: string
  endDate: string
  /** L'ordre compte : la première catégorie est la principale. */
  tags: string[]
  description: string
  registrationDeadline: string
  registrationUrl: string
  externalUrl: string
  contactEmail: string
  registrationNote: string
  /** L'édition précédente du même festival, choisie parmi les doublons (vide : aucune). */
  previousEditionId: string
  /** La position d'une adresse choisie parmi les suggestions ; vide si l'adresse est libre. */
  latitude: number | null
  longitude: number | null
  geoPrecision: '' | 'precise' | 'city'
}

/** Modifier un champ du brouillon. */
export type UpdateFn = <K extends keyof EventDraft>(key: K, value: EventDraft[K]) => void

const EMPTY_DRAFT: EventDraft = {
  name: '',
  isPrivate: false,
  address: '',
  city: '',
  department: '',
  startDate: '',
  endDate: '',
  tags: [],
  description: '',
  registrationDeadline: '',
  registrationUrl: '',
  externalUrl: '',
  contactEmail: '',
  registrationNote: '',
  previousEditionId: '',
  latitude: null,
  longitude: null,
  geoPrecision: '',
}

const DRAFT_KEY = 'flwsh-event-draft'

function writeDraft(draft: EventDraft): boolean {
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(draft))
    return true
  } catch {
    /* stockage indisponible : le brouillon ne vaut que pour cette visite */
    return false
  }
}

export function parseDraft(raw: string | null): EventDraft {
  if (!raw) return EMPTY_DRAFT
  try {
    // Un brouillon écrit par une version antérieure peut manquer des champs :
    // on part toujours du gabarit vide et on écrase avec ce qu'on a.
    return { ...EMPTY_DRAFT, ...(JSON.parse(raw) as Partial<EventDraft>) }
  } catch {
    return EMPTY_DRAFT
  }
}

function readDraft(): EventDraft {
  try {
    return parseDraft(localStorage.getItem(DRAFT_KEY))
  } catch {
    return EMPTY_DRAFT
  }
}

/** Une adresse choisie parmi les suggestions remplit le lieu entier, position comprise. */
export function placePicked(place: PlaceSuggestion): Partial<EventDraft> {
  return {
    address: place.address,
    city: place.city,
    department: place.department,
    latitude: place.latitude,
    longitude: place.longitude,
    geoPrecision: 'precise',
  }
}

const NO_POSITION = { latitude: null, longitude: null, geoPrecision: '' } as const

/** Une adresse retouchée à la main ne garde pas la position d'une autre. */
export function addressTyped(address: string): Partial<EventDraft> {
  return { address, ...NO_POSITION }
}

/** Ni une ville, ni un département retouchés : la position suivait l'ancien lieu. */
export function placeTyped(key: 'city' | 'department', value: string): Partial<EventDraft> {
  return { [key]: value, ...NO_POSITION }
}

/** Le lieu d'un événement, tel que le brouillon le porte. */
export type Place = Pick<
  EventDraft,
  'address' | 'city' | 'department' | 'latitude' | 'longitude' | 'geoPrecision'
>

export const EMPTY_PLACE: Place = { address: '', city: '', department: '', ...NO_POSITION }

/** Le brouillon dit-il ce lieu ? La position suit le texte, elle ne se compare pas. */
export function isSamePlace(draft: EventDraft, place: Place): boolean {
  return (
    draft.address === place.address &&
    draft.city === place.city &&
    draft.department === place.department
  )
}

/** Étapes du parcours, dans l'ordre. */
export const STEPS = ['L’événement', 'Où et quand', 'Catégories', 'Détails'] as const

/**
 * Ce qui manque pour passer à l'étape suivante. `null` = on peut avancer.
 * Reprend les règles de la V1 : un événement privé n'a pas besoin de
 * catégories, puisqu'il n'entre pas dans l'annuaire.
 */
export function blockingReason(draft: EventDraft, step: number): string | null {
  if (step === 0) {
    return draft.name.trim().length >= 3 ? null : 'Donne-lui un nom d’au moins trois lettres.'
  }
  if (step === 1) {
    if (!draft.city.trim()) return 'La ville est nécessaire.'
    if (!draft.department.trim()) return 'Le département est nécessaire.'
    if (!draft.startDate) return 'La date de début est nécessaire.'
    if (draft.endDate && draft.endDate < draft.startDate) {
      return 'La date de fin tombe avant le début.'
    }
    return null
  }
  if (step === 2) {
    if (draft.isPrivate) return null
    return draft.tags.length > 0 ? null : 'Choisis au moins une catégorie.'
  }
  return null
}

/**
 * La première étape qui bloque, ou `null`. La barre laisse revenir à une étape faite et en
 * repartir sans repasser par « Continuer » : la création revérifie donc tout.
 */
export function firstBlockedStep(draft: EventDraft): number | null {
  const index = STEPS.findIndex((_, step) => blockingReason(draft, step) !== null)
  return index === -1 ? null : index
}

/** Ce qui empêche d'enregistrer une fiche modifiée (lot 10c), dit exactement ; `null` sinon. */
export function editBlocker(draft: EventDraft): string | null {
  const blocked = firstBlockedStep(draft)
  return blocked === null ? null : blockingReason(draft, blocked)
}

/**
 * L'état du brouillon, tel qu'un statut peut l'annoncer.
 * `quiet`   rien à annoncer — fiche vierge, ou frappe encore en cours
 * `kept`    écrit dans le stockage du navigateur, il survivra à l'onglet
 * `refused` le navigateur refuse d'écrire — il faut le dire, pas le taire
 */
type DraftStatus = 'quiet' | 'kept' | 'refused'

/**
 * Le temps de silence après lequel on considère qu'une saisie est posée.
 * Le statut annonce un champ rempli, pas un caractère tapé : il apparaîtrait
 * sinon à la première lettre, en plein milieu de la frappe.
 */
const SETTLE_MS = 900

/** Un brouillon vierge : le statut se tait tant qu'on n'a rien tapé. */
export function isBlank(draft: EventDraft): boolean {
  return Object.values(draft).every((value) => {
    if (typeof value === 'string') return value.trim() === ''
    if (Array.isArray(value)) return value.length === 0
    return value === false || value === null // « événement privé », et la position
  })
}

export function useEventDraft() {
  // Lu une seule fois : ce brouillon de départ dit aussi si le statut doit
  // s'afficher d'emblée — on revient sur une saisie, personne n'est en train
  // d'écrire, il n'y a rien à attendre.
  const [initialDraft] = useState(readDraft)
  const [draft, setDraft] = useState<EventDraft>(initialDraft)
  const [stored, setStored] = useState(true)
  const [settled, setSettled] = useState(() => !isBlank(initialDraft))

  // Le brouillon survit à la fermeture de l'onglet : c'est la raison d'être
  // de cet écran plutôt qu'une modale. On retient si l'écriture a tenu —
  // un statut qui affirme « sauvegardé » doit l'avoir vérifié.
  useEffect(() => {
    setStored(writeDraft(draft))
  }, [draft])

  // Le statut attend un silence pour se montrer. Une fois posé il reste :
  // il dirait la même chose à chaque frappe, autant ne pas le faire clignoter.
  useEffect(() => {
    if (isBlank(draft)) {
      setSettled(false)
      return
    }
    if (settled) return
    const timer = setTimeout(() => setSettled(true), SETTLE_MS)
    return () => clearTimeout(timer)
  }, [draft, settled])

  const status: DraftStatus = !settled ? 'quiet' : stored ? 'kept' : 'refused'

  const update = useCallback(<K extends keyof EventDraft>(key: K, value: EventDraft[K]) => {
    setDraft((previous) => ({ ...previous, [key]: value }))
  }, [])

  const patch = useCallback((fields: Partial<EventDraft>) => {
    setDraft((previous) => ({ ...previous, ...fields }))
  }, [])

  const toggleTag = useCallback((tag: string) => {
    setDraft((previous) => ({
      ...previous,
      tags: previous.tags.includes(tag)
        ? previous.tags.filter((existing) => existing !== tag)
        : [...previous.tags, tag],
    }))
  }, [])

  const clear = useCallback(() => {
    setDraft(EMPTY_DRAFT)
    try {
      localStorage.removeItem(DRAFT_KEY)
    } catch {
      /* rien à nettoyer */
    }
  }, [])

  return { draft, update, patch, toggleTag, clear, status }
}
