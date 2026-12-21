/**
 * QUOI     — le décor du bas de l'accueil : un camion aménagé roule à travers les collines, et la
 *            frise des douze mois à venir posée sur la route, un lien par mois vers le calendrier.
 * POURQUOI — maquette du copilote (20/12/2026, Uriel : « en bas, la déco avec la frise annuelle ») :
 *            plus il reste de notes, plus les collines sont raides ; plus la frise compte de dates,
 *            plus le camion file, et à vingt il devient une fusée (Uriel, 21/12/2026 : « ce serait
 *            motivant ») ; une réponse donne un coup
 *            d'accélérateur ; quand tout est en ordre, le camion file au camp du bord du lac et
 *            s'y installe (`copilotCamp.ts`, Uriel 21/12/2026) ; une note qui revient le fait repartir.
 * ATTENTION — le dessin (canvas) est décoratif ; la frise porte seule le sens. Les teintes sont
 *            celles de la maquette, en dur ; le thème sombre a sa nuit (lune, fenêtres et phares
 *            allumés, Uriel 21/12/2026), relue à chaque image : l'interrupteur la change aussitôt.
 */
import { useEffect, useRef, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { formatMonthLabel, formatMonthShort } from '@/lib/dates'
import { campAwning, campGround, campLake, campMountains } from './copilotCamp'
import { ROCKET_DATES, rocketLift, rocketTrail } from './copilotRocket'
import type { MonthBucket } from './useDashboard'

interface CopilotSceneProps {
  months: MonthBucket[]
  /** Le nombre de notes en attente : la raideur des collines. */
  load: number
  /** Monte à chaque note réglée : le camion accélère un instant. */
  settled: number
  /** L'avatar du compte, peint sur le flanc du camion ; sans lui, la fenêtre arrière. */
  logo: string | null
}

export function CopilotScene({ months, load, settled, logo }: CopilotSceneProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const state = useRef<Motor>({ target: load, boost: 0, pace: 1, rocket: false, logo: null })
  const booked = months.reduce((sum, month) => sum + month.count, 0)
  useEffect(() => {
    state.current.target = load
  }, [load])

  useEffect(() => {
    // Chaque date le pousse un peu plus (Uriel : « c'est progressif ») : il flâne sans date, va deux
    // fois plus vite à dix, six fois à vingt, et plafonne à trente.
    const pace = 0.6 + 0.14 * Math.min(booked, 10) + 0.4 * Math.max(0, Math.min(booked, 20) - 10)
    state.current.pace = pace + 0.2 * Math.max(0, Math.min(booked, 30) - 20)
    state.current.rocket = booked >= ROCKET_DATES
  }, [booked])

  useEffect(() => {
    if (settled > 0) state.current.boost = 1
  }, [settled])

  useEffect(() => {
    const motor = state.current
    motor.logo = null
    if (!logo) return
    const image = new Image()
    image.onload = () => {
      motor.logo = image
    }
    image.src = logo
    return () => {
      image.onload = null
    }
  }, [logo])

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
      <div className="copilot-scene__route">
        <div className="season-chart">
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
        <p className="copilot-scene__pace">
          {booked >= ROCKET_DATES
            ? 'Plus de vingt dates cette saison : le camion décolle.'
            : 'Plus ta saison compte de dates, plus le camion file.'}
        </p>
      </div>
    </section>
  )
}

/* --- Le dessin, repris de la maquette ------------------------------------ */

interface Motor {
  target: number
  boost: number
  /** L'allure de croisière, tirée des dates de la frise. */
  pace: number
  /** Vingt dates et plus : l'habit de fusée. */
  rocket: boolean
  /** Chargé : il remplace la fenêtre arrière. */
  logo: HTMLImageElement | null
}

/** Le jour, en parchemin, et sa nuit pour le thème sombre. */
const DAY = {
  // Un parchemin (Uriel, 21/12/2026), pâli le même jour : le paysage se rapproche des gris chauds
  // de l'interface, seuls le camion et la frise gardent leur couleur.
  sky: '#f0e2c8',
  far: '#f3efe8',
  mid: '#ebe5da',
  verge: '#f7f4ee',
  field: '#e4ddd0',
  line: '#fcfbf8',
  wall: '#f8f5f0',
  roof: '#dcc6b3',
  door: '#b3a596',
  spire: '#b3a596',
  bush: '#d8d0c2',
  trunk: '#ab9f92',
  poplar: '#cdc4b4',
  body: '#fff7ee',
  lamp: '#ffd391',
  night: false,
}
type Palette = typeof DAY
const NIGHT: Palette = {
  sky: '#e6eaf0',
  far: '#2d3542',
  mid: '#252c38',
  verge: '#363e4b',
  field: '#1b2029',
  line: '#8c95a4',
  wall: '#4c5564',
  roof: '#56505e',
  door: '#e3a85f',
  spire: '#383e4a',
  bush: '#2d3644',
  trunk: '#21252d',
  poplar: '#293240',
  body: '#d0d5dd',
  lamp: '#ffd391',
  night: true,
}
/** Quelques étoiles, aux mêmes places à chaque image : (x en part de largeur, y au-dessus de l'horizon). */
const STARS = [
  [0.06, 150],
  [0.15, 110],
  [0.24, 168],
  [0.33, 128],
  [0.45, 176],
  [0.52, 104],
  [0.61, 150],
  [0.69, 120],
  [0.83, 160],
  [0.9, 112],
  [0.96, 140],
] as const

const CAB = new Path2D('M-60-11V-58Q-60-65-53-65H20Q29-65 34-57L45-39L57-35Q62-33 62-26V-11Z')
const GLASS = new Path2D('M21-58H26Q29-58 31-55L40-39H21Z')

/** Lance le dessin ; rend de quoi l'arrêter. Sans mouvement voulu, une seule image. */
function drive(element: HTMLCanvasElement, g: CanvasRenderingContext2D, motor: Motor) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  let width = 0
  let height = 0
  let load = motor.target
  let rise = 0
  let distance = 0
  let speed = 1
  let last = 0
  let frame = 0
  let c: Palette = DAY
  // Le camp : sa place sur la route (même unité que `distance`), et les secondes passées à l'arrêt.
  // À l'ouverture sans rien à régler, le camion y est déjà installé.
  let camp: number | null = motor.target === 0 ? 0 : null
  let rest = camp === null ? 0 : 3.5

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
  const triangle = (color: string | CanvasGradient, points: number[]) => {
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
    box(c.wall, -11, -13, 22, 18)
    triangle(c.roof, [-14, -13, 0, -22, 14, -13])
    box(c.door, -3, -7, 5, 7)
  }
  const village = (n: number) => {
    if (n === 3) {
      box(c.wall, -5, -30, 11, 36)
      triangle(c.spire, [-7, -30, 0.5, -48, 8, -30])
      g.translate(19, 2)
      house()
      g.translate(-42, 3)
      house()
    } else if (n === 5) house()
    else {
      ball(c.bush, 0, -7, 9)
      ball(c.bush, 11, -4, 7)
    }
  }
  const poplar = (n: number) => {
    if (n % 2) return
    for (const x of n === 4 ? [0, 22, 44] : [0]) {
      box(c.trunk, x - 1, -14, 2, 18)
      g.fillStyle = c.poplar
      g.beginPath()
      g.ellipse(x, -34, 7, 25, 0, 0, 7)
      g.fill()
    }
  }
  const van = (offset: number, ms: number) => {
    campAwning(g, c.body, rest)
    if (motor.rocket && motor.target > 0) rocketTrail(g, c.night, ms)
    box('#8a5a38', -44, -76, 20, 10)
    box('#d79a55', -22, -73, 16, 7)
    box('#5c5650', -50, -67, 56, 2.5)
    g.fillStyle = c.body
    g.fill(CAB)
    g.save()
    g.clip(CAB)
    box('#964623', -62, -31, 126, 22)
    g.restore()
    g.fillStyle = '#33464f'
    g.fill(GLASS)
    const logo = motor.logo
    if (logo) {
      // Le logo du compte, en macaron sur le flanc : recadré au carré, cerclé de la carrosserie.
      ball('#5c5650', -31, -45, 13)
      g.save()
      g.beginPath()
      g.arc(-31, -45, 12, 0, 7)
      g.clip()
      const side = Math.min(logo.naturalWidth, logo.naturalHeight)
      g.drawImage(
        logo,
        (logo.naturalWidth - side) / 2,
        (logo.naturalHeight - side) / 2,
        side,
        side,
        -43,
        -57,
        24,
        24,
      )
      g.restore()
    } else {
      box('#33464f', -46, -55, 30, 17)
      box('#e3a85f', -46, -55, 8, 17)
      box('#e3a85f', -24, -55, 8, 17)
    }
    g.strokeStyle = '#2b1a1255'
    g.lineWidth = 1.2
    g.strokeRect(-8, -57, 24, 44)
    box('#2b1a12', 10, -35, 4, 2)
    if (c.night) {
      // Les phares éclairent la route devant le camion.
      const beam = g.createLinearGradient(60, 0, 190, 0)
      beam.addColorStop(0, 'rgb(255 211 145 / 45%)')
      beam.addColorStop(1, 'rgb(255 211 145 / 0%)')
      // Garé, il les éteint.
      g.globalAlpha = 1 - Math.min(1, rest / 0.5)
      triangle(beam, [58, -28, 190, -46, 190, 6])
      g.globalAlpha = 1
    }
    ball(c.lamp, 58, -26, 3)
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
    const spot = width * (width < 600 ? 0.34 : 0.38)
    const camping = motor.target === 0
    // Tout est en ordre : le camp est posé juste hors de l'écran, le camion file s'y garer.
    if (camping && (camp === null || camp < distance)) camp = distance + (width + 20 - spot) / 38
    const left = camping && camp !== null ? camp - distance : Infinity
    if (left <= 0) rest = Math.min(3.5, rest + dt)
    // Une note revient : il range le camp, deux fois plus vite qu'il ne l'a monté, puis repart.
    else if (!camping) rest = Math.max(0, rest - dt * 2)
    speed += ((camping ? 4 : rest > 0 ? 0 : motor.pace) - speed) * Math.min(1, dt * 1.6)
    // Un freinage constant : il se pose pile à sa place, en ~3 s.
    speed = Math.min(speed, Math.sqrt(2.7 * Math.max(0, left)))
    distance += Math.min(dt * (camping ? 1 : 1 + motor.boost * 3.2) * speed, left)
    if (!camping && camp !== null && (distance - camp) * 38 > width + 1000) camp = null
    // Un ressort amorti : le relief part sans à-coup et se pose sans rebond, en ~2 s quel que soit l'écran.
    rise += (6.25 * (motor.target - load) - 5 * rise) * dt
    load = calm ? motor.target : load + rise * dt
    if (!width) return
    c = document.documentElement.dataset.theme === 'dark' ? NIGHT : DAY
    g.clearRect(0, 0, width, height)
    const y = height - (height < 270 ? 206 : 232)
    const offset = distance * 38
    if (c.night)
      for (const [sx, sy] of STARS) ball('rgb(236 233 245 / 70%)', width * sx, y - sy, 1.2)
    const sun = Math.min(c.night ? 30 : 44, width * (c.night ? 0.07 : 0.1))
    // Sur téléphone, le dessin est bas : l'astre descend pour ne pas toucher le bord.
    ball(c.sky, width * 0.74, Math.max(y - 18, sun + 4), sun)
    ground(y - 4, distance * 4 + 300, 2, c.far)
    const site = camp === null ? null : spot + (camp - distance) * 38
    const shown = site !== null && site < width + 40 && site > -1000
    if (shown) campMountains(g, c.night, site, y + 51, width)
    along(y + 22, distance * 13, 1, 96, village)
    ground(y + 22, distance * 13, 1, c.mid)
    if (shown) campLake(g, c.night, site, y + 51, width)
    along(y + 46, offset, 0, 210, poplar)
    const road = (q: number) => y + 46 + hill(q + offset, 0)
    ground(y + 44, offset, 0, c.verge)
    ground(y + 44, offset, 0, c.field, 13)
    g.strokeStyle = c.line
    g.lineWidth = 1.6
    g.setLineDash([14, 14])
    g.lineDashOffset = offset % 28
    g.beginPath()
    for (let q = 0; q <= width + 6; q += 6) g.lineTo(q, road(q) + 5)
    g.stroke()
    g.setLineDash([])
    const x = spot
    if (shown) campGround(g, c.night, site, road(site) + 5, rest, ms)
    g.save()
    g.translate(x, road(x) + 3)
    g.rotate(Math.atan((road(x + 37) - road(x - 37)) / 74))
    // La fusée lève le nez, en pivotant sur la roue arrière.
    if (motor.rocket && motor.target > 0) {
      g.translate(-36, 2)
      g.rotate((rocketLift(ms) * Math.PI) / 180)
      g.translate(36, -3)
    }
    van(offset, ms)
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
    // Redimensionner efface le dessin : il est repeint aussitôt, sinon une image vide clignote.
    paint(last)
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
