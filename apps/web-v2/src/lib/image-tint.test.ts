/**
 * QUOI     — les tests de lib/image-tint.ts : la teinte tirée d'une image.
 * POURQUOI — la couleur porte du texte blanc : sa clarté ne doit jamais bouger.
 */
import { describe, expect, it } from 'vitest'
import { tintOf } from './image-tint'

const pixels = (...rgba: number[][]) => new Uint8ClampedArray(rgba.flat())

describe('tintOf', () => {
  it('une couleur franche l’emporte sur le blanc autour d’elle', () => {
    const white = [255, 255, 255, 255]
    expect(tintOf(pixels(white, white, white, [20, 40, 220, 255]))).toBe('hsl(234 55% 28%)')
  })

  it('noir et blanc, ou image vide : un gris sombre', () => {
    expect(tintOf(pixels([0, 0, 0, 255], [255, 255, 255, 255]))).toBe('hsl(0 0% 28%)')
    expect(tintOf(pixels([200, 10, 10, 0]))).toBe('hsl(0 0% 28%)')
  })
})
