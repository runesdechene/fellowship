/**
 * QUOI     — où mènent `/` et `/copilote` selon le forfait : le copilote est l'accueil d'un
 *            Conquérant ; sans Conquérant, l'accueil est le calendrier et `/copilote` montre le
 *            copilote flouté, avec l'invitation.
 * POURQUOI — Uriel, 21/12/2026 : le copilote est réservé à Conquérant.
 */
import { Navigate } from 'react-router-dom'
import { usePlan } from '@/lib/usePlan'
import { CopilotPage } from './CopilotPage'

export function HomeRoute() {
  const { conquerant } = usePlan()
  return conquerant ? <CopilotPage /> : <Navigate to="/calendrier" replace />
}

export function CopilotRoute() {
  const { conquerant } = usePlan()
  return conquerant ? <Navigate to="/" replace /> : <CopilotPage />
}
