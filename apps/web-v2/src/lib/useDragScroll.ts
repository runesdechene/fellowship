/**
 * QUOI     — tirer une zone à défilement horizontal à la souris, comme on le fait au doigt.
 * POURQUOI — demandé par Uriel le 19/10/2026 : la frise du calendrier et les rangées de l'Explorer
 *            se parcourent en les saisissant, pas seulement par les flèches ou la navigation.
 *            Dans une rangée aimantée, le relâcher GLISSE vers la carte la plus proche : rendre
 *            l'aimantation d'un coup la faisait sauter (Uriel, 01/12/2026).
 * ATTENTION — la souris seule : le tactile défile déjà de lui-même. Un geste de moins de quatre
 *            pixels reste un clic ; après un vrai glisser, le clic qui suit est avalé (sinon on
 *            ouvrirait la carte sur laquelle on a lâché). `dragging` reste vrai pendant le glissement
 *            final : c'est lui qui tient l'aimantation coupée jusqu'à l'arrivée.
 */
import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from 'react'

const DRAG_THRESHOLD = 4

/** Au-delà, l'arrivée est tenue pour faite, même si le défilement ne l'a pas dite. */
const GLIDE_LIMIT_MS = 800

/** La position d'arrêt la plus proche de là où l'on a lâché, sans dépasser le bout de la rangée. */
export function nearestSnap(points: number[], current: number, max: number): number {
  return points
    .map((point) => Math.min(Math.max(point, 0), max))
    .reduce(
      (best, point) => (Math.abs(point - current) < Math.abs(best - current) ? point : best),
      max,
    )
}

/**
 * Glisse vers la carte la plus proche, puis prévient. Rend de quoi abandonner en route, ou `null`
 * si la rangée y est déjà. `arrived` n'est jamais appelé avant le retour d'un abandon : sinon il
 * resterait « en cours » pour toujours, et le glisser suivant ne couperait plus l'aimantation.
 */
function glideToSnap(element: HTMLElement, arrived: () => void): (() => void) | null {
  const style = getComputedStyle(element)
  const start = element.getBoundingClientRect().left + (parseFloat(style.scrollPaddingLeft) || 0)
  const points = [...element.children].map(
    (child) => child.getBoundingClientRect().left - start + element.scrollLeft,
  )
  const left = nearestSnap(points, element.scrollLeft, element.scrollWidth - element.clientWidth)
  if (Math.abs(element.scrollLeft - left) < 1) {
    arrived()
    return null
  }
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  function stop() {
    clearTimeout(timer)
    element.removeEventListener('scroll', check)
  }
  function finish() {
    stop()
    arrived()
  }
  // On guette la position elle-même : `scrollend` manque à Safari, et celui du glisser à peine
  // fini arriverait trop tôt.
  function check() {
    if (Math.abs(element.scrollLeft - left) < 1) finish()
  }
  const timer = setTimeout(finish, GLIDE_LIMIT_MS)
  element.addEventListener('scroll', check)
  element.scrollTo({ left, behavior: still ? 'auto' : 'smooth' })
  return stop
}

interface DragScrollOptions {
  /** Où mener la zone ; par défaut, elle suit la souris sans amorti. */
  pull?: (left: number) => void
  /** Au relâcher d'un vrai glisser. */
  settle?: () => void
}

export function useDragScroll({ pull, settle }: DragScrollOptions = {}) {
  const grab = useRef<{ x: number; left: number; moved: boolean; snaps: boolean } | null>(null)
  /** Le glissement final en cours, de quoi l'abandonner. */
  const glide = useRef<(() => void) | null>(null)
  const swallowClick = useRef(false)
  const [dragging, setDragging] = useState(false)

  // Une page quittée en plein glissement ne laisse rien en attente.
  useEffect(() => () => glide.current?.(), [])

  function rest() {
    glide.current = null
    setDragging(false)
  }

  function release(event: PointerEvent<HTMLElement>) {
    const current = grab.current
    grab.current = null
    if (!current?.moved) return
    swallowClick.current = true
    // Qui cale lui-même (le calendrier, sur ses mois) garde la main.
    if (current.snaps && !settle) {
      glide.current = glideToSnap(event.currentTarget, rest)
      return
    }
    rest()
    settle?.()
  }

  const handlers = {
    onPointerDown(event: PointerEvent<HTMLElement>) {
      if (event.pointerType !== 'mouse' || event.button !== 0) return
      const element = event.currentTarget
      // Rattrapée en plein glissement, la rangée est encore « tenue » : elle reprend d'ici.
      const caught = glide.current !== null
      glide.current?.()
      glide.current = null
      if (caught) element.scrollTo({ left: element.scrollLeft })
      grab.current = {
        x: event.clientX,
        left: element.scrollLeft,
        moved: caught,
        snaps: caught || getComputedStyle(element).scrollSnapType !== 'none',
      }
    },
    onPointerMove(event: PointerEvent<HTMLElement>) {
      const current = grab.current
      if (!current) return
      if (!current.moved) {
        if (Math.abs(event.clientX - current.x) < DRAG_THRESHOLD) return
        current.moved = true
        event.currentTarget.setPointerCapture(event.pointerId)
        setDragging(true)
      }
      const left = current.left - (event.clientX - current.x)
      if (pull) pull(left)
      else event.currentTarget.scrollLeft = left
    },
    onPointerUp: release,
    onPointerCancel: release,
    // Le navigateur glisserait l'image ou le lien saisi au lieu de la zone.
    onDragStart(event: MouseEvent<HTMLElement>) {
      event.preventDefault()
    },
    onClickCapture(event: MouseEvent<HTMLElement>) {
      if (!swallowClick.current) return
      swallowClick.current = false
      event.stopPropagation()
      event.preventDefault()
    },
  }

  return { dragging, handlers }
}
