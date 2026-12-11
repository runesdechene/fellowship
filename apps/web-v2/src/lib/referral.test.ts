/**
 * QUOI     — les règles du parrainage : base du code, lien, phrase des filleuls.
 * POURQUOI — un code ou un lien faux fait perdre son mois au parrain.
 */
import { describe, expect, test } from 'vitest'
import { referralBase, referralLink, referralStats } from './referral'

describe('referralBase', () => {
  test('majuscules sans accents, lettres et chiffres, 20 au plus', () => {
    expect(referralBase('Runes de Chêne')).toBe('RUNESDECHENE')
    expect(referralBase('L’atelier du Pooka !')).toBe('LATELIERDUPOOKA')
    expect(referralBase('a'.repeat(30))).toHaveLength(20)
  })
})

describe('referralLink', () => {
  test('la racine du site, quel que soit l’écran', () => {
    expect(referralLink('https://flw.sh', 'RUNESDECHENE')).toBe('https://flw.sh/?r=RUNESDECHENE')
  })
})

describe('referralStats', () => {
  test('le nombre d’exposants ramenés', () => {
    expect(referralStats(0)).toBe('Personne pour l’instant : ton badge apparaît au premier.')
    expect(referralStats(1)).toBe('1 exposant ramené')
    expect(referralStats(3)).toBe('3 exposants ramenés')
  })
})
