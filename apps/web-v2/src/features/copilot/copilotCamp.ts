/**
 * QUOI     — le camp au bord du lac, dessiné sous le copilote quand tout est en ordre : la montagne,
 *            le lac, le terre-plein et son feu, l'auvent et la chaise du camion.
 * POURQUOI — maquette « L'arrivée au camp » validée par Uriel le 21/12/2026 (« C'est parfait ») :
 *            quand la dernière note part, le camion ne s'arrête plus au milieu des collines, il file
 *            se garer au bord d'un lac, au pied d'une montagne, et s'installe.
 * ATTENTION — les tracés sont ceux de la maquette (repère 1160 × 240, camion centré en 536, sol en
 *            200), recopiés tels quels : on les place par une transformation, jamais en recalculant
 *            les points. `rest` compte les secondes depuis l'arrêt : chaque étape de l'installation
 *            en lit sa part, et le départ la fait redescendre, donc tout se range à l'envers.
 */

const MOCK_X = 536
const MOCK_GROUND = 200
/** L'échelle du camion dans `CopilotScene` : ce qui est posé à côté de lui la reprend. */
const NEAR = 1.1

const DAY = {
  mount: '#e3dacb',
  mount2: '#d9cfbf',
  // Un blanc froid, et son flanc à l'ombre : le blanc chaud de la maquette se perdait dans le ciel.
  snow: '#eef2f3',
  shade: '#d9e0e3',
  pine: '#cdc4b4',
  lake: '#dde3e1',
  glint: '#eef1ef',
  glintAlpha: 0.9,
  mirror: 0.5,
  gravel: '#dcd2c1',
}
type Colors = typeof DAY
const NIGHT: Colors = {
  mount: '#303846',
  mount2: '#283040',
  snow: '#8c95a4',
  shade: '#6f7888',
  pine: '#222a36',
  lake: '#1a2029',
  glint: '#e6eaf0',
  glintAlpha: 0.55,
  mirror: 0.35,
  gravel: '#2b323d',
}

// Au-delà de 1160, la maquette s'arrêtait : la montagne redescend en pente douce jusque sous les
// collines du milieu, sinon son bout se voit coupé net quand le camion repart.
const MOUNT = new Path2D(
  'M690 158L790 92L850 46L884 74L918 60L962 26L1030 90L1090 118L1160 112L1400 150L1640 190V240H690Z',
)
const SNOW = new Path2D(
  'M850 46L872 64L860 62L851 70L842 62L832 66ZM962 26L990 52L976 50L964 60L952 50L938 56Z',
)
const SHADE = new Path2D('M850 46L872 64L860 62L851 70ZM962 26L990 52L976 50L964 60Z')
const MOUNT2 = new Path2D('M760 158L860 104L930 128L1010 96L1120 150L1160 146L1560 190V240H760Z')
const PINES = new Path2D(
  [
    [712, 30],
    [734, 22],
    [1110, 34],
    [1134, 26],
    [1088, 22],
  ]
    .map(([x = 0, h = 0]) => `M${x} ${164 - h}L${x + h * 0.32} 164H${x - h * 0.32}Z`)
    .join(''),
)
const LAKE = new Path2D(
  'M650 170C720 156 920 154 1110 160C1140 168 1132 186 1092 192C920 200 730 198 662 190C640 186 636 176 650 170Z',
)
const MIRROR = new Path2D('M790 160L850 196L918 168L962 200L1030 166Z')
const GLINTS = [
  [1040, 166, 40],
  [1050, 173, 26],
  [1058, 180, 14],
  [760, 172, 22],
  [900, 178, 18],
] as const
const AWNING = new Path2D('M0 4L-58 18L-58 22L0 9Z')
const STRIPES = new Path2D('M-12 7L-24 10L-24 14L-12 11ZM-36 12L-48 15L-48 19L-36 16Z')
const POLES = new Path2D('M-56 22V58M-8 10V58')
const CHAIR = new Path2D('M-40 58L-30 44M-30 58L-40 44M-42 44H-28M-28 44V34')
const LOGS = new Path2D('M-14 4L14 -2M-14 -2L14 4')
const FLAME = new Path2D('M0 -22C8 -12 10 -6 6 0H-6C-10 -6 -6 -14 0 -22Z')
const HEART = new Path2D('M0 -12C4 -7 4 -3 2 0H-2C-4 -3 -3 -7 0 -12Z')
const SMOKE = new Path2D('M641 170C634 158 650 150 641 138C634 128 648 120 642 108')
const SMOKE2 = new Path2D('M647 160C656 150 644 142 652 132')

/** La part d'une étape, de 0 à 1, adoucie au départ et à l'arrivée. */
function step(rest: number, from: number, length: number) {
  const t = Math.min(1, Math.max(0, (rest - from) / length))
  return t * t * (3 - 2 * t)
}

/** Pose le repère de la maquette sur le camp : `x` est la place du camion, `ground` le sol. */
function frame(g: CanvasRenderingContext2D, x: number, ground: number, sx: number, sy: number) {
  g.translate(x, ground)
  g.scale(sx, sy)
  g.translate(-MOCK_X, -MOCK_GROUND)
}

/** Le lointain se tasse sur un écran étroit ou bas : la cime reste sous le bord du dessin. */
function far(width: number, ground: number) {
  return [Math.min(1, Math.max(0.55, width / 1160)), Math.min(1, (ground - 12) / 180)] as const
}

/** La montagne et ses sapins, derrière les collines du milieu. */
export function campMountains(
  g: CanvasRenderingContext2D,
  night: boolean,
  x: number,
  ground: number,
  width: number,
) {
  const c = night ? NIGHT : DAY
  g.save()
  frame(g, x, ground, ...far(width, ground))
  g.fillStyle = c.mount
  g.fill(MOUNT)
  g.fillStyle = c.snow
  g.fill(SNOW)
  g.fillStyle = c.shade
  g.fill(SHADE)
  g.fillStyle = c.mount2
  g.fill(MOUNT2)
  g.fillStyle = c.pine
  g.fill(PINES)
  g.restore()
}

/** Le lac, la montagne qui s'y mire, et la lumière sur l'eau. */
export function campLake(
  g: CanvasRenderingContext2D,
  night: boolean,
  x: number,
  ground: number,
  width: number,
) {
  const c = night ? NIGHT : DAY
  g.save()
  frame(g, x, ground, ...far(width, ground))
  g.fillStyle = c.lake
  g.fill(LAKE)
  g.save()
  g.clip(LAKE)
  g.globalAlpha = c.mirror
  g.fillStyle = c.mount
  g.fill(MIRROR)
  g.restore()
  g.globalAlpha = c.glintAlpha
  g.fillStyle = c.glint
  for (const [gx, gy, gw] of GLINTS) {
    g.beginPath()
    g.roundRect(gx, gy, gw, 2, 1)
    g.fill()
  }
  g.restore()
}

/** Le terre-plein et le feu : il s'allume après l'auvent, fume le jour, éclaire la nuit. */
export function campGround(
  g: CanvasRenderingContext2D,
  night: boolean,
  x: number,
  ground: number,
  rest: number,
  ms: number,
) {
  const c = night ? NIGHT : DAY
  g.save()
  frame(g, x, ground, NEAR, NEAR)
  g.fillStyle = c.gravel
  g.beginPath()
  g.ellipse(530, 198, 104, 10, 0, 0, 7)
  g.fill()
  const halo = night ? step(rest, 1.44, 1.2) : 0
  if (halo > 0) {
    g.save()
    g.translate(640, 186)
    g.scale(1, 34 / 70)
    const glow = g.createRadialGradient(0, 0, 0, 0, 0, 70)
    glow.addColorStop(0, `rgb(255 211 145 / ${45 * halo}%)`)
    glow.addColorStop(1, 'rgb(255 211 145 / 0%)')
    g.fillStyle = glow
    g.beginPath()
    g.arc(0, 0, 70, 0, 7)
    g.fill()
    g.restore()
  }
  const fire = step(rest, 1.44, 0.72)
  if (fire > 0) {
    g.save()
    g.translate(640, 192)
    g.scale(fire, fire)
    g.strokeStyle = '#8a5a38'
    g.lineWidth = 4
    g.lineCap = 'round'
    g.stroke(LOGS)
    // La flamme vacille, une respiration toutes les 0,9 s.
    const breath = (1 + Math.sin((ms / 900) * Math.PI)) / 2
    g.transform(1, 0, Math.tan(((breath * 6 - 3) * Math.PI) / 180), 0.88 + breath * 0.18, 0, 0)
    g.fillStyle = '#e0a052'
    g.fill(FLAME)
    g.fillStyle = '#f6d38a'
    g.fill(HEART)
    g.restore()
  }
  const smoke = night ? 0 : step(rest, 2.16, 1.2)
  if (smoke > 0) {
    g.translate(0, 8 * (1 - smoke))
    g.lineCap = 'round'
    g.globalAlpha = 0.75 * smoke
    g.lineWidth = 3
    g.strokeStyle = '#cfc6b6'
    g.stroke(SMOKE)
    g.lineWidth = 2
    g.strokeStyle = '#ddd5c7'
    g.stroke(SMOKE2)
  }
  g.restore()
}

/** L'auvent qui se déplie de l'arrière du camion, puis la chaise : dans le repère du camion. */
export function campAwning(g: CanvasRenderingContext2D, body: string, rest: number) {
  const unfold = step(rest, 0.24, 0.96)
  if (unfold <= 0) return
  g.save()
  g.translate(-63, -63)
  g.scale(NEAR, NEAR)
  g.globalAlpha = step(rest, 1.2, 0.48)
  g.strokeStyle = '#8a7b66'
  g.lineWidth = 2
  g.lineCap = 'round'
  g.stroke(CHAIR)
  g.globalAlpha = 1
  g.scale(unfold, 1)
  g.fillStyle = '#c9733a'
  g.fill(AWNING)
  g.fillStyle = body
  g.fill(STRIPES)
  g.stroke(POLES)
  g.restore()
}
