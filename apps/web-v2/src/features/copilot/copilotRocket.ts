/**
 * QUOI     — la fusée : à vingt dates et plus sur la frise, le camion crache une flamme, laisse des
 *            traînées derrière lui et lève le nez.
 * POURQUOI — Uriel, 21/12/2026 : la vitesse du camion suit les dates de la saison, et « si la
 *            personne a plus de 20 dates, il se sent comme une fusée ». Maquette validée le même
 *            jour (« Excellent la fusée ! »). Seul l'habit change à vingt : la vitesse, elle, monte
 *            date après date (`CopilotScene`).
 * ATTENTION — tracés de la maquette, dans le repère du camion de la maquette : on les pose par la
 *            même transformation que l'auvent du camp (`copilotCamp.ts`).
 */

/** À partir de combien de dates le camion devient une fusée. */
export const ROCKET_DATES = 20

const FLAME = new Path2D('M2 22C-30 14 -70 26 -96 30C-70 34 -30 46 2 40Z')
const HEART = new Path2D('M2 26C-20 22 -44 30 -58 31C-44 33 -20 40 2 36Z')
/** Les traînées : départ, hauteur, longueur, avance dans leur cycle. */
const STREAKS = [
  [-120, -4, 90, 0],
  [-150, 10, 130, 0.24],
  [-180, 46, 70, 0.54],
  [-210, -18, 60, 0.76],
] as const

/** Le nez levé, en degrés : il respire autour de 2,75°, comme sur la maquette. */
export function rocketLift(ms: number) {
  return -(2.75 + 0.75 * Math.sin((ms / 500) * Math.PI))
}

/** La flamme et les traînées, derrière le camion, dans son repère. */
export function rocketTrail(g: CanvasRenderingContext2D, night: boolean, ms: number) {
  g.save()
  g.translate(-63, -63)
  g.scale(1.1, 1.1)
  g.fillStyle = night ? '#4a5262' : '#d9cfbf'
  for (const [x, y, width, advance] of STREAKS) {
    const t = (ms / 500 + advance) % 1
    g.globalAlpha = 0.9 * Math.min(1, t / 0.3, (1 - t) / 0.7)
    g.beginPath()
    g.roundRect(x + 40 - 200 * t, y, width, 3, 1.5)
    g.fill()
  }
  g.globalAlpha = 1
  // La flamme vacille vite, depuis l'arrière du camion.
  const flicker = (1 + Math.sin((ms / 120) * Math.PI)) / 2
  g.translate(2, 31)
  g.scale(0.82 + 0.26 * flicker, 0.92 + 0.12 * flicker)
  g.translate(-2, -31)
  g.fillStyle = '#e0a052'
  g.fill(FLAME)
  g.fillStyle = '#f6d38a'
  g.fill(HEART)
  g.restore()
}
