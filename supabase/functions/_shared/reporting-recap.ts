// reporting-recap : l'e-mail du mois à l'expert-comptable, tel qu'il part — l'objet, le texte et les
// deux exports de versements (Shopify et SumUp). Une seule fabrique et un seul envoi pour l'automatique
// (reporting-quotidien/recap.ts) et pour la page Récap (reporting-recap) : ce qu'on voit est ce qui part.
import { encodeBase64 } from 'jsr:@std/encoding@1/base64'
import { lireSecret } from './reporting-superpdp.ts'
import { moisSuivant, versementsShopify, versementsSumup } from './reporting-lecture-versements.ts'
import { csvVersementsShopify, csvVersementsSumup, releveShopify, releveSumup } from './reporting-versements.ts'
import { horsTvaParPays, messageVersements, nomDuMois, type Releve } from './reporting-ventes.ts'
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

export async function preparerRecap(entite: string, environnement: string, mois: string) {
  const admin = getSupabaseAdmin()
  const { data: sources, error: sourcesErreur } = await admin.from('reporting_sources')
    .select('type, identifiant').eq('entity_actor_id', entite).eq('actif', true).order('type')
  if (sourcesErreur) throw sourcesErreur
  const { data: note, error: noteErreur } = await admin.from('reporting_recap_notes').select('note')
    .eq('entity_actor_id', entite).eq('mois', `${mois}-01`).maybeSingle()
  if (noteErreur) throw noteErreur

  const { data: entreprise, error: entrepriseErreur } = await admin.from('reporting_entreprises')
    .select('recap_intro, recap_conclusion').eq('entity_actor_id', entite).single()
  if (entrepriseErreur) throw entrepriseErreur
  const intro: string | null = entreprise.recap_intro
  const conclusion: string | null = entreprise.recap_conclusion
  const [annee, m] = mois.split('-').map(Number)
  const { data: jours, error: joursErreur } = await admin.from('reporting_journees').select('detail')
    .eq('entity_actor_id', entite).eq('environnement', environnement)
    .gte('jour', `${mois}-01`).lt('jour', `${moisSuivant(mois)}-01`)
  if (joursErreur) throw joursErreur
  // Un mois lu en partie ne dit pas « rien hors TVA » : il le signale.
  const horsTva = jours.length === new Date(Date.UTC(annee, m, 0)).getUTCDate() ? horsTvaParPays(jours) : null

  const secret = (nom: string) => lireSecret(entite, 'sources', nom)
  const fichier = nomDuMois(mois).replace(' ', '-')
  const pieces: PieceJointe[] = []
  const releves: Releve[] = []
  for (const s of sources) {
    if (s.type === 'shopify') {
      const versements = await versementsShopify(s.identifiant, await secret('shopify_client_id'), await secret('shopify_client_secret'), mois)
      pieces.push({ nom: `shopify-versements-${fichier}.csv`, csv: csvVersementsShopify(versements) })
      releves.push(releveShopify(versements))
    } else {
      const lignes = await versementsSumup(await secret('sumup_api_key'), mois)
      pieces.push({ nom: `sumup-versements-${fichier}.csv`, csv: csvVersementsSumup(lignes) })
      releves.push(releveSumup(lignes))
    }
  }
  return { ...messageVersements(mois, releves, note?.note ?? null, intro, horsTva, conclusion), intro, conclusion, note: note?.note ?? null, pieces }
}

/** Envoie le récap d'un mois. Les réponses reviennent à l'adresse d'alerte (à défaut, au propriétaire). */
export async function expedierRecap(
  e: Omit<Destinataires, 'environnement' | 'recap_comptable_email'>,
  destinataire: string,
  recap: Awaited<ReturnType<typeof preparerRecap>>,
) {
  const reponse = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${Deno.env.get('RESEND_API_KEY')}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: '"Runes de Chêne" <notifications@equipe.flw.sh>',
      reply_to: await adresseAlerte(e) ?? undefined,
      to: [destinataire],
      subject: recap.sujet,
      text: recap.texte,
      attachments: recap.pieces.map((p) => ({ filename: p.nom, content: encodeBase64(new TextEncoder().encode(p.csv)) })),
    }),
  })
  if (!reponse.ok) throw new Error(`Resend ${reponse.status}`)
}

/** Garde la trace d'un envoi : la page le montre, et l'automatique ne renverra pas ce mois. */
export async function retenirRecap(entite: string, mois: string, destinataire: string) {
  const { error } = await getSupabaseAdmin().from('reporting_recap_envois')
    .insert({ entity_actor_id: entite, mois: `${mois}-01`, envoye_a: destinataire })
  if (error) throw error
}

/** Le dernier envoi d'un mois ; sans mois, celui du mois le plus récent. null : rien n'est parti. */
export async function dernierEnvoi(entite: string, mois?: string) {
  let envois = getSupabaseAdmin().from('reporting_recap_envois').select('mois, envoye_a, envoye_le')
    .eq('entity_actor_id', entite)
  if (mois) envois = envois.eq('mois', `${mois}-01`)
  const { data, error } = await envois.order('mois', { ascending: false }).order('envoye_le', { ascending: false })
    .limit(1).maybeSingle()
  if (error) throw error
  return data
}
