// reporting-recap : le récap d'un mois pour l'expert-comptable, tel qu'il part — l'objet, le texte et
// les deux pièces jointes (versements Shopify et SumUp). Une seule fabrique pour l'envoi du 11
// (reporting-quotidien/recap.ts) et pour l'aperçu de la page Récap (reporting-recap) : ce qu'on voit
// est ce qui part.
import { lireSecret } from './reporting-superpdp.ts'
import { moisSuivant, versementsShopify, versementsSumup } from './reporting-lecture-versements.ts'
import { csvVersementsShopify, csvVersementsSumup } from './reporting-versements.ts'
import { messageRecap, nomDuMois } from './reporting-ventes.ts'
import { getSupabaseAdmin } from './supabase-admin.ts'

export interface PieceJointe { nom: string; csv: string }

interface Destinataires { entity_actor_id: string; environnement: string; alerte_email: string | null; recap_comptable_email: string | null }

/** L'adresse d'alerte, ou à défaut celle du propriétaire de l'enseigne (le plus ancien s'ils sont plusieurs). */
export async function adresseAlerte(e: Omit<Destinataires, 'environnement' | 'recap_comptable_email'>): Promise<string | null> {
  if (e.alerte_email) return e.alerte_email
  const admin = getSupabaseAdmin()
  const { data: proprietaire, error } = await admin.from('memberships').select('user_actor_id')
    .eq('entity_actor_id', e.entity_actor_id).eq('role', 'owner').order('created_at').limit(1).maybeSingle()
  if (error) throw error
  if (!proprietaire) return null
  const { data: compte, error: compteErreur } = await admin.from('users').select('email')
    .eq('actor_id', proprietaire.user_actor_id).maybeSingle()
  if (compteErreur) throw compteErreur
  return compte?.email ?? null
}

/** À qui part le récap : l'expert-comptable dès que son adresse est remplie, bac à sable compris (le bac
 *  à sable ne concerne que l'envoi à l'administration) ; adresse vide, l'adresse d'alerte, pour relire. */
export function destinataireRecap(e: Destinataires): Promise<string | null> {
  return e.recap_comptable_email ? Promise.resolve(e.recap_comptable_email) : adresseAlerte(e)
}

/** Le jour où part le récap d'un mois : le 11 du mois suivant. */
export function envoiDuRecap(mois: string): string {
  return `${moisSuivant(mois)}-11`
}

export async function preparerRecap(entite: string, environnement: string, mois: string) {
  const admin = getSupabaseAdmin()
  const suivant = moisSuivant(mois)
  const { data: jours, error } = await admin.from('reporting_journees').select('jour, statut, lignes, detail')
    .eq('entity_actor_id', entite).eq('environnement', environnement)
    .gte('jour', `${mois}-01`).lt('jour', `${suivant}-01`).order('jour')
  if (error) throw error
  const { data: sources, error: sourcesErreur } = await admin.from('reporting_sources')
    .select('type, identifiant').eq('entity_actor_id', entite).eq('actif', true).order('type')
  if (sourcesErreur) throw sourcesErreur
  const { data: note, error: noteErreur } = await admin.from('reporting_recap_notes').select('note')
    .eq('entity_actor_id', entite).eq('mois', `${mois}-01`).maybeSingle()
  if (noteErreur) throw noteErreur
  // Le premier envoi réel : avant lui, le récap donne les chiffres calculés, sans les dire déclarés.
  const { data: entreprise, error: entrepriseErreur } = await admin.from('reporting_entreprises')
    .select('envoi_a_partir_du').eq('entity_actor_id', entite).single()
  if (entrepriseErreur) throw entrepriseErreur

  const secret = (nom: string) => lireSecret(entite, 'sources', nom)
  const fichier = nomDuMois(mois).replace(' ', '-')
  const pieces: PieceJointe[] = []
  for (const s of sources) {
    if (s.type === 'shopify') {
      const versements = await versementsShopify(s.identifiant, await secret('shopify_client_id'), await secret('shopify_client_secret'), mois)
      pieces.push({ nom: `shopify-versements-${fichier}.csv`, csv: csvVersementsShopify(versements) })
    } else {
      pieces.push({ nom: `sumup-versements-${fichier}.csv`, csv: csvVersementsSumup(await versementsSumup(await secret('sumup_api_key'), mois)) })
    }
  }
  // Au bac à sable, rien ne part à l'administration : le récap ne dit jamais « déclaré ».
  const debut = environnement === 'production' ? entreprise.envoi_a_partir_du : null
  return { ...messageRecap(mois, jours, note?.note ?? null, debut), note: note?.note ?? null, pieces }
}
