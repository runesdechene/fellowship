// reporting-flux-serveur : la page Flux d'un mois, tirée des journées écrites et des mouvements lus chez
// Shopify et SumUp. Un seul assemblage pour la page (reporting-flux) et l'alerte du matin.
import { fluxDuMois, type Mouvement } from './reporting-flux.ts'
import { moisSuivant, mouvementsShopify, mouvementsSumup } from './reporting-lecture-versements.ts'
import { jourDe } from './reporting-shopify.ts'
import { lireSecret } from './reporting-superpdp.ts'
import { getSupabaseAdmin } from './supabase-admin.ts'

export async function preparerFlux(entite: string, environnement: string, mois: string) {
  const admin = getSupabaseAdmin()
  const aujourdhui = jourDe(new Date().toISOString())
  const [journees, sources, entreprise] = await Promise.all([
    admin.from('reporting_journees').select('jour, statut, lignes, detail').eq('entity_actor_id', entite)
      .eq('environnement', environnement).gte('jour', `${mois}-01`).lt('jour', `${moisSuivant(mois)}-01`).order('jour'),
    admin.from('reporting_sources').select('type, identifiant').eq('entity_actor_id', entite).eq('actif', true).order('type'),
    admin.from('reporting_entreprises').select('envoi_a_partir_du').eq('entity_actor_id', entite).single(),
  ])
  if (journees.error) throw journees.error
  if (sources.error) throw sources.error
  if (entreprise.error) throw entreprise.error

  const secret = (nom: string) => lireSecret(entite, 'sources', nom)
  const mouvements: Partial<Record<'shopify' | 'sumup', Mouvement[]>> = {}
  for (const s of sources.data) {
    if (s.type === 'shopify') {
      mouvements.shopify = await mouvementsShopify(s.identifiant, await secret('shopify_client_id'), await secret('shopify_client_secret'), mois)
    } else {
      mouvements.sumup = await mouvementsSumup(await secret('sumup_api_key'), mois, aujourdhui)
    }
  }
  // Comme le récap : au bac à sable, rien n'est « parti » ; les journées vérifiées comptent.
  const debut = environnement === 'production' ? entreprise.data.envoi_a_partir_du : null
  return fluxDuMois(mois, journees.data, mouvements, debut, aujourdhui)
}
