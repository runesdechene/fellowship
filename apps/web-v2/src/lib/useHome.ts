/**
 * QUOI     — l'adresse de l'accueil de l'acteur actif, et celle de son copilote.
 * POURQUOI — le copilote est l'accueil d'un Conquérant ; sans Conquérant, l'accueil est le
 *            calendrier et le copilote, flouté, vit à `/copilote` (Uriel, 21/12/2026).
 */
import { usePlan } from './usePlan'

export function useHome(): { home: string; copilot: string } {
  const { conquerant } = usePlan()
  return conquerant ? { home: '/', copilot: '/' } : { home: '/calendrier', copilot: '/copilote' }
}
