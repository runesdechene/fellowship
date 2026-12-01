// alerte : l'unique e-mail du matin, s'il y a quelque chose de neuf à voir (ou une échéance proche).
// Le texte parti est gardé (derniere_alerte) pour ne pas le redire. Une panne d'e-mail n'arrête rien.
import { preparerFlux } from '../_shared/reporting-flux-serveur.ts'
import { adresseAlerte } from '../_shared/reporting-recap.ts'
import { jourDe } from '../_shared/reporting-shopify.ts'
import { lireDeclarations, obtenirJeton } from '../_shared/reporting-superpdp.ts'
import { alerteARedire, type Declaration, messageAlerte } from '../_shared/reporting-ventes.ts'
import { getSupabaseAdmin } from '../_shared/supabase-admin.ts'
import type { Entreprise } from './envoi.ts'

const REJETS = ['ppf:ereporting-rejected', 'ppf:ereporting-ack-error']

export async function alerter(e: Entreprise, muettes: string[]) {
  try {
    const destinataire = await adresseAlerte(e)
    if (!destinataire) return false
    const { data: jours, error } = await getSupabaseAdmin().from('reporting_journees').select('jour, statut')
      .eq('entity_actor_id', e.entity_actor_id).eq('environnement', e.environnement)
      .in('statut', ['a_verifier', 'refusee', 'inconnue', 'en_attente']).order('jour')
    if (error) throw error
    // La panne du suivi se dit dans l'e-mail ; elle ne doit pas taire les journées bloquées.
    let declarations: Declaration[] = []
    const silences = [...muettes]
    try {
      declarations = await lireDeclarations(await obtenirJeton(e.entity_actor_id, e.environnement))
    } catch (err) {
      console.error('[reporting-quotidien] suivi', e.entity_actor_id, err)
      silences.push('Le suivi SuperPDP')
    }
    let ecarts: string[] = []
    try {
      ecarts = await ecartsRecents(e)
    } catch (err) {
      console.error('[reporting-quotidien] flux', e.entity_actor_id, err)
      silences.push('Le rapprochement des versements')
    }
    const message = messageAlerte(jours, silences, declarations.filter((d) => REJETS.includes(d.statut ?? '')), e.rappel_echeance, ecarts)
    // Plus rien à dire : on oublie le dernier e-mail, pour qu'un nouveau souci reparte aussitôt.
    if (!message) {
      await retenir(e, null)
      return false
    }
    if (!alerteARedire(message.texte, e.derniere_alerte, jours, jourDe(new Date().toISOString()))) return false

    const reponse = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${Deno.env.get('RESEND_API_KEY')}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: '"Fellowship" <notifications@equipe.flw.sh>', to: [destinataire], subject: message.sujet, text: message.texte,
      }),
    })
    if (!reponse.ok) throw new Error(`Resend ${reponse.status}`)
    await retenir(e, message.texte)
    return true
  } catch (err) {
    console.error('[reporting-quotidien] alerte', e.entity_actor_id, err)
    return false
  }
}

/** Les écarts de rapprochement qui alertent : le mois d'hier, et le précédent jusqu'au 15. */
async function ecartsRecents(e: Entreprise) {
  const hier = jourDe(new Date(Date.now() - 86_400_000).toISOString())
  const mois = [hier.slice(0, 7)]
  if (Number(hier.slice(8)) <= 15) {
    mois.push(new Date(Date.parse(`${mois[0]}-01T12:00:00Z`) - 86_400_000).toISOString().slice(0, 7))
  }
  const flux = await Promise.all(mois.map((m) => preparerFlux(e.entity_actor_id, e.environnement, m)))
  return [...new Set(flux.flatMap((f) => f.sources).flatMap((s) => s.ecarts).filter((x) => x.alerte).map((x) => x.message))].sort()
}

/** Garde le texte du dernier e-mail parti (null : rien en cours). */
async function retenir(e: Entreprise, texte: string | null) {
  if (e.derniere_alerte === texte) return
  const { error } = await getSupabaseAdmin().from('reporting_entreprises').update({ derniere_alerte: texte })
    .eq('entity_actor_id', e.entity_actor_id)
  if (error) throw error
}
