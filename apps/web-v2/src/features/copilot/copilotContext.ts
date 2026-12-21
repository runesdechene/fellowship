/**
 * QUOI     — le copilote de l'acteur actif, chargé une fois par la coquille (AppShell).
 * POURQUOI — la page et la pastille de la barre latérale lisent les mêmes notes : une réponse
 *            sur la page fait baisser le chiffre aussitôt (Uriel, 21/12/2026).
 */
import { createContext, useContext } from 'react'
import type { useCopilot } from './useCopilot'

export const CopilotContext = createContext<ReturnType<typeof useCopilot> | null>(null)

export function useShellCopilot(): ReturnType<typeof useCopilot> {
  const copilot = useContext(CopilotContext)
  if (!copilot) throw new Error('Le copilote se lit dans la coquille (AppShell).')
  return copilot
}
