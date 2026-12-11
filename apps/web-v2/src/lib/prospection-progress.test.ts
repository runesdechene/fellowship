/**
 * QUOI     — les tests du statut « Où on en est » et de l'état d'un mail récent.
 * POURQUOI — la règle de relance d'Uriel (11/12/2026) se lit dans ces comptes ; ils se vérifient
 *            sans l'écran.
 */
import { describe, expect, it } from 'vitest'
import { progressOf, recentState, templateLabel } from './prospection'

describe('progressOf', () => {
  it('compte chaque état, range le reste dans « écartés », et dit les semaines restantes', () => {
    const rows = [
      { etat: 'compte', envois: 1 },
      { etat: 'compte', envois: 0 },
      { etat: 'a_relancer', envois: 1 },
      { etat: 'echec', envois: 1 },
      { etat: 'injoignable', envois: 0 },
      ...Array.from({ length: 51 }, () => ({ etat: 'a_contacter', envois: 0 })),
    ]
    const progress = progressOf(rows)
    expect(progress.total).toBe(56)
    expect(progress.contacted).toBe(3)
    expect(progress.counts.compte).toBe(2)
    expect(progress.counts.ecartes).toBe(2)
    expect(progress.bounced).toBe(1)
    expect(progress.weeksLeft).toBe(2)
  })
})

describe('recentState', () => {
  it('la réponse passe avant tout, puis l’échec, puis la remise', () => {
    expect(recentState('delivre', 'a_repondu').label).toBe('A répondu')
    expect(recentState('rebond', 'envoye').tone).toBe('brique')
    expect(recentState('delivre', 'envoye').label).toBe('Remis')
    expect(recentState('envoye', 'envoye').label).toBe('Envoyé')
  })
})

describe('templateLabel', () => {
  it('retire « Premier contact - »', () => {
    expect(templateLabel('Premier contact - Connaissance - Uriel ')).toBe('Connaissance - Uriel')
  })
})
