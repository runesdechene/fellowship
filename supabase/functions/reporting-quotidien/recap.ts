// recap : l'envoi automatique du récap à l'expert-comptable, dès le 11 de chaque mois pour le mois
// précédent, s'il est activé. Un 11 raté se rattrape au passage suivant ; un mois déjà parti, même à la
// main, ne repart pas. Il va à l'adresse de l'expert-comptable, sinon à l'adresse d'alerte.
// Le contenu et l'envoi viennent de _shared/reporting-recap.ts, comme sur la page Récap.
import { dernierEnvoi, destinataireRecap, expedierRecap, preparerRecap, retenirRecap } from '../_shared/reporting-recap.ts'
import { recapAEnvoyer } from '../_shared/reporting-ventes.ts'
import type { Entreprise } from './envoi.ts'

export async function envoyerRecap(e: Entreprise, aujourdhui: string) {
  const debut = new Date(`${aujourdhui.slice(0, 7)}-01T12:00:00Z`)
  debut.setUTCMonth(debut.getUTCMonth() - 1)
  const mois = debut.toISOString().slice(0, 7)
  if (!e.recap_comptable) return false
  try {
    const parti = await dernierEnvoi(e.entity_actor_id)
    if (!recapAEnvoyer(mois, aujourdhui, parti?.mois ?? null)) return false
    const destinataire = await destinataireRecap(e)
    if (!destinataire) return false
    await expedierRecap(e, destinataire, await preparerRecap(e.entity_actor_id, e.environnement, mois))
    await retenirRecap(e.entity_actor_id, mois, destinataire)
    return true
  } catch (err) {
    console.error('[reporting-quotidien] récap', e.entity_actor_id, err)
    return false
  }
}
