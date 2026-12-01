/**
 * QUOI     — la couleur d'une image : sa teinte dominante, assombrie pour porter du texte blanc.
 * POURQUOI — Uriel, 01/12/2026 : sans bannière, la carte d'un arrivant prend la couleur de son
 *            avatar. Les couleurs vives pèsent plus que les gris ; une image en noir et blanc
 *            donne un gris sombre. Logique pure, testée seule.
 */

/** La clarté fixe de la carte : assez sombre pour le texte blanc, quelle que soit la teinte. */
const LIGHTNESS = 28
const MAX_SATURATION = 55

/** `pixels` : les octets RVBA d'un canevas. Rend une couleur CSS. */
export function tintOf(pixels: Uint8ClampedArray): string {
  let red = 0
  let green = 0
  let blue = 0
  let total = 0
  for (let i = 0; i < pixels.length; i += 4) {
    const [r = 0, g = 0, b = 0, alpha = 0] = pixels.subarray(i, i + 4)
    if (alpha < 128) continue
    // Le carré de l'écart entre canaux : un gris compte à peine, une couleur franche beaucoup.
    const weight = 1 + (Math.max(r, g, b) - Math.min(r, g, b)) ** 2
    red += r * weight
    green += g * weight
    blue += b * weight
    total += weight
  }
  if (total === 0) return `hsl(0 0% ${String(LIGHTNESS)}%)`
  return darkened(red / total / 255, green / total / 255, blue / total / 255)
}

/** La même teinte, à la clarté de la carte. */
function darkened(r: number, g: number, b: number): string {
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const span = max - min
  let hue = 0
  if (span > 0) {
    if (max === r) hue = ((g - b) / span + 6) % 6
    else if (max === g) hue = (b - r) / span + 2
    else hue = (r - g) / span + 4
  }
  const saturation = span === 0 ? 0 : span / (1 - Math.abs(max + min - 1))
  const capped = Math.min(Math.round(saturation * 100), MAX_SATURATION)
  return `hsl(${String(Math.round(hue * 60))} ${String(capped)}% ${String(LIGHTNESS)}%)`
}
