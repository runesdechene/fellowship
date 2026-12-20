/**
 * QUOI     — le décor du bas de l'accueil : un camion aménagé roule à travers les collines, et la
 *            frise des douze mois à venir posée sur la route, un lien par mois vers le calendrier.
 * POURQUOI — maquette du copilote (20/12/2026, Uriel : « en bas, la déco avec la frise annuelle ») :
 *            plus il reste de notes, plus les collines sont raides ; une réponse donne un coup
 *            d'accélérateur ; quand tout est en ordre, le camion s'arrête.
 * ATTENTION — le dessin (canvas) est décoratif ; la frise porte seule le sens. Les teintes sont
 *            celles de la maquette, en dur : le paysage ne change pas avec le thème.
 */
import { useEffect, useRef, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { formatMonthLabel, formatMonthShort } from '@/lib/dates'
import type { MonthBucket } from './useDashboard'

interface CopilotSceneProps {
  months: MonthBucket[]
  /** Le nombre de notes en attente : la raideur des collines. */
  load: number
  /** Monte à chaque note réglée : le camion accélère un instant. */
  settled: number
}

export function CopilotScene({ months, load, settled }: CopilotSceneProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const state = useRef({ target: load, boost: 0 })
  useEffect(() => {
    state.current.target = load
  }, [load])

  useEffect(() => {
    if (settled > 0) state.current.boost = 1
  }, [settled])

  useEffect(() => {
    const element = canvas.current
    const context = element?.getContext('2d')
    if (!element || !context) return
    return drive(element, context, state.current)
  }, [])

  const max = Math.max(1, ...months.map((month) => month.count))

  return (
    <section className="copilot-scene" aria-label="Ma saison">
      <canvas ref={canvas} className="copilot-scene__canvas" aria-hidden="true" />
      <div className="copilot-scene__route season-chart">
        {months.map((month, index) => {
          const classes = ['season-chart__column']
          if (month.count === 0) classes.push('season-chart__column--empty')
          if (index === 0) classes.push('season-chart__column--current')
          const ratio = max > 1 && month.count > 0 ? (month.count - 1) / (max - 1) : 0
          return (
            <Link
              key={month.key}
              className={classes.join(' ')}
              to={`/calendrier?mois=${month.key}`}
              aria-label={`${formatMonthLabel(month.date)}, ${month.count || 'aucune'} date${month.count > 1 ? 's' : ''}`}
            >
              <span
                className="season-chart__bar"
                style={{ '--bar-ratio': String(ratio) } as CSSProperties}
              >
                {month.count > 0 && <span className="season-chart__value">{month.count}</span>}
              </span>
              <span className="season-chart__month">{formatMonthShort(month.date)}</span>
            </Link>
          )
        })}
      </div>
    </section>
  )
}

/* --- Le dessin, repris de la maquette ------------------------------------ */

interface Motor {
  target: number
  boost: number
}

const CAB = new Path2D('M-60-11V-58Q-60-65-53-65H20Q29-65 34-57L45-39L57-35Q62-33 62-26V-11Z')
const GLASS = new Path2D('M21-58H26Q29-58 31-55L40-39H21Z')

/** Lance le dessin ; rend de quoi l'arrêter. Sans mouvement voulu, une seule image. */
function drive(element: HTMLCanvasElement, g: CanvasRenderingContext2D, motor: Motor) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  let width = 0
  let height = 0
  let load = motor.target
  let distance = 0
  let speed = 1
  let last = 0
  let frame = 0

  const hill = (x: number, k: number) => {
    const amplitude = [3 + load * 4.5, 7 + load * 4, 10 + load * 3][k] ?? 0
    const length = [170, 120, 210][k] ?? 170
    return (
      Math.sin(x / length + k * 2) * amplitude + Math.sin(x / (length * 0.43) + k) * amplitude * 0.3
    )
  }
  const box = (color: string, x: number, y: number, w: number, h: number) => {
    g.fillStyle = color
    g.fillRect(x, y, w, h)
  }
  const ball = (color: string, x: number, y: number, r: number) => {
    g.fillStyle = color
    g.beginPath()
    g.arc(x, y, r, 0, 7)
    g.fill()
  }
  const triangle = (color: string, points: number[]) => {
    g.fillStyle = color
    g.beginPath()
    for (let i = 0; i < points.length; i += 2) g.lineTo(points[i] ?? 0, points[i + 1] ?? 0)
    g.fill()
  }
  const ground = (y: number, offset: number, k: number, color: string, dy = 0) => {
    g.fillStyle = color
    g.beginPath()
    g.moveTo(0, height)
    for (let x = 0; x <= width + 6; x += 6) g.lineTo(x, y + dy + hill(x + offset, k))
    g.lineTo(width + 6, height)
    g.fill()
  }
  // Ce qui pousse au bord : la position suit le décor, le choix suit son numéro.
  const along = (y: number, offset: number, k: number, step: number, draw: (n: number) => void) => {
    for (let i = Math.floor((offset - 80) / step); i * step < offset + width + 80; i++) {
      const x = i * step + ((i * i * 37) % step) * 0.5 - offset
      g.save()
      g.translate(x, y + hill(x + offset, k))
      draw(((i % 7) + 7) % 7)
      g.restore()
    }
  }
  const house = () => {
    box('#f4e8d8', -11, -13, 22, 18)
    triangle('#b4622f', [-14, -13, 0, -22, 14, -13])
    box('#6b5244', -3, -7, 5, 7)
  }
  const village = (n: number) => {
    if (n === 3) {
      box('#f4e8d8', -5, -30, 11, 36)
      triangle('#6b5244', [-7, -30, 0.5, -48, 8, -30])
      g.translate(19, 2)
      house()
      g.translate(-42, 3)
      house()
    } else if (n === 5) house()
    else {
      ball('#6f8a5c', 0, -7, 9)
      ball('#6f8a5c', 11, -4, 7)
    }
  }
  const poplar = (n: number) => {
    if (n % 2) return
    for (const x of n === 4 ? [0, 22, 44] : [0]) {
      box('#4a3a2c', x - 1, -14, 2, 18)
      g.fillStyle = '#486a4c'
      g.beginPath()
      g.ellipse(x, -34, 7, 25, 0, 0, 7)
      g.fill()
    }
  }
  const van = (offset: number) => {
    box('#8a5a38', -44, -76, 20, 10)
    box('#d79a55', -22, -73, 16, 7)
    box('#5c5650', -50, -67, 56, 2.5)
    g.fillStyle = '#fff7ee'
    g.fill(CAB)
    g.save()
    g.clip(CAB)
    box('#964623', -62, -31, 126, 22)
    g.restore()
    g.fillStyle = '#33464f'
    g.fill(GLASS)
    box('#33464f', -46, -55, 30, 17)
    box('#e3a85f', -46, -55, 8, 17)
    box('#e3a85f', -24, -55, 8, 17)
    g.strokeStyle = '#2b1a1255'
    g.lineWidth = 1.2
    g.strokeRect(-8, -57, 24, 44)
    box('#2b1a12', 10, -35, 4, 2)
    ball('#ffd391', 58, -26, 3)
    box('#4a453f', -63, -14, 128, 4)
    for (const x of [-36, 37]) {
      ball('#26211d', x, -9, 11)
      ball('#d3cec8', x, -9, 5)
      g.save()
      g.translate(x, -9)
      g.rotate(offset / 11)
      box('#26211d', -5, -0.8, 10, 1.6)
      g.restore()
    }
  }

  function paint(ms: number) {
    const dt = Math.min(0.05, (ms - last) / 1000)
    last = ms
    motor.boost *= 0.985
    // Tout est en ordre : le camion s'arrête doucement.
    speed += ((motor.target > 0 ? 1 : 0) - speed) * Math.min(1, dt * 1.6)
    distance += dt * (1 + motor.boost * 3.2) * speed
    load = calm ? motor.target : load + (motor.target - load) * 0.018
    if (!width) return
    g.clearRect(0, 0, width, height)
    const y = height - (height < 270 ? 206 : 232)
    const offset = distance * 38
    ball('#e3a85f', width * 0.74, y - 18, Math.min(44, width * 0.1))
    ground(y - 4, distance * 4 + 300, 2, '#c9d3b8')
    along(y + 22, distance * 13, 1, 96, village)
    ground(y + 22, distance * 13, 1, '#93aa7c')
    along(y + 46, offset, 0, 210, poplar)
    const road = (q: number) => y + 46 + hill(q + offset, 0)
    ground(y + 44, offset, 0, '#d9cdb9')
    ground(y + 44, offset, 0, '#2f4a3a', 13)
    g.strokeStyle = '#fff7ee'
    g.lineWidth = 1.6
    g.setLineDash([14, 14])
    g.lineDashOffset = offset % 28
    g.beginPath()
    for (let q = 0; q <= width + 6; q += 6) g.lineTo(q, road(q) + 5)
    g.stroke()
    g.setLineDash([])
    const x = width * (width < 600 ? 0.34 : 0.38)
    g.save()
    g.translate(x, road(x) + 3)
    g.rotate(Math.atan((road(x + 37) - road(x - 37)) / 74))
    van(offset)
    g.restore()
  }

  function size() {
    const rect = element.getBoundingClientRect()
    const ratio = Math.min(devicePixelRatio || 1, 2)
    width = rect.width
    height = rect.height
    element.width = width * ratio
    element.height = height * ratio
    g.setTransform(ratio, 0, 0, ratio, 0, 0)
    if (calm) paint(last)
  }

  const observer = new ResizeObserver(size)
  observer.observe(element)
  size()
  const loop = (ms: number) => {
    paint(ms)
    frame = requestAnimationFrame(loop)
  }
  if (!calm) frame = requestAnimationFrame(loop)
  return () => {
    observer.disconnect()
    cancelAnimationFrame(frame)
  }
}
