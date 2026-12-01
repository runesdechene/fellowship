// reporting-recap : la page Récap d'un mois — destinataire, objet, texte et pièces jointes, fabriqués
// exactement comme l'envoi automatique (_shared/reporting-recap.ts). Avec `envoyer: true` (le bouton
// « Envoyer », propriétaire seul, mois terminé), l'e-mail part.
// Avec `note` dans le corps, enregistre d'abord la précision du mois (vide : l'efface).
// Auth : verify_jwt = true, puis can_act_as (les membres) ; écrire la note demande is_entity_owner.

import { createClient } from 'jsr:@supabase/supabase-js@2'
import { corsHeaders } from '../_shared/cors.ts'
import { dernierEnvoi, destinataireRecap, expedierRecap, preparerRecap, retenirRecap } from '../_shared/reporting-recap.ts'
import { jourDe } from '../_shared/reporting-shopify.ts'
import { getSupabaseAdmin } from '../_shared/supabase-admin.ts'

const MOIS = /^\d{4}-(0[1-9]|1[0-2])$/

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405)

  const userClient = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
  })
  const { data: { user } } = await userClient.auth.getUser()
  if (!user) return json({ error: 'unauthorized' }, 401)

  const body = (await req.json().catch(() => null)) as { entite?: string; mois?: string; note?: string; intro?: string; conclusion?: string; envoyer?: boolean; a?: string } | null
  if (!body?.entite || !body.mois || !MOIS.test(body.mois)) return json({ error: 'invalid_body' }, 400)
  if (body.note !== undefined && (typeof body.note !== 'string' || body.note.length > 2000)) {
    return json({ error: 'invalid_note' }, 400)
  }
  // L'introduction et la conclusion : les textes de l'enseigne, gardés d'un mois sur l'autre.
  const textes = Object.entries({ recap_intro: body.intro, recap_conclusion: body.conclusion })
    .filter(([, texte]) => texte !== undefined)
  if (textes.some(([, texte]) => typeof texte !== 'string' || texte.length > 2000)) {
    return json({ error: 'invalid_text' }, 400)
  }
  const { data: membre } = await userClient.rpc('can_act_as', { target_actor: body.entite })
  if (membre !== true) return json({ error: 'forbidden' }, 403)

  const proprietaire = async () => (await userClient.rpc('is_entity_owner', { target_entity: body.entite })).data === true

  try {
    if (body.note !== undefined) {
      if (!await proprietaire()) return json({ error: 'forbidden' }, 403)
      const note = body.note.trim()
      const notes = getSupabaseAdmin().from('reporting_recap_notes')
      const { error: noteErreur } = note
        ? await notes.upsert({ entity_actor_id: body.entite, mois: `${body.mois}-01`, note, modifiee_par: user.id, modifiee_le: new Date().toISOString() })
        : await notes.delete().eq('entity_actor_id', body.entite).eq('mois', `${body.mois}-01`)
      if (noteErreur) throw noteErreur
    }

    if (textes.length > 0) {
      if (!await proprietaire()) return json({ error: 'forbidden' }, 403)
      const { error: texteErreur } = await getSupabaseAdmin().from('reporting_entreprises')
        .update(Object.fromEntries(textes.map(([colonne, texte]) => [colonne, texte!.trim() || null])))
        .eq('entity_actor_id', body.entite)
      if (texteErreur) throw texteErreur
    }

    const lire = () => getSupabaseAdmin().from('reporting_entreprises')
      .select('entity_actor_id, environnement, alerte_email, recap_comptable_email')
      .eq('entity_actor_id', body.entite!).maybeSingle()
    const { data: e, error } = await lire()
    if (error) throw error
    if (!e) return json({ error: 'not_found' }, 404)
    const recap = await preparerRecap(e.entity_actor_id, e.environnement, body.mois)
    const destinataire = await destinataireRecap(e)

    if (body.envoyer) {
      if (!await proprietaire()) return json({ error: 'forbidden' }, 403)
      // Un mois en cours n'a pas tous ses versements.
      if (body.mois >= jourDe(new Date().toISOString()).slice(0, 7)) return json({ error: 'mois_en_cours' }, 409)
      // L'adresse confirmée à l'écran doit être celle qui va recevoir.
      if (!destinataire || body.a !== destinataire) return json({ error: 'destinataire_change' }, 409)
      await expedierRecap(e, destinataire, recap)
      // Un essai à soi-même ne compte pas : seul un envoi à l'expert-comptable est retenu.
      if (destinataire === e.recap_comptable_email) await retenirRecap(e.entity_actor_id, body.mois, destinataire)
    }
    const envoi = await dernierEnvoi(e.entity_actor_id, body.mois)

    return json({
      ...recap,
      destinataire,
      versLeComptable: destinataire !== null && destinataire === e.recap_comptable_email,
      envoi: envoi ? { a: envoi.envoye_a, le: envoi.envoye_le } : null,
      environnement: e.environnement,
    })
  } catch (err) {
    console.error('[reporting-recap]', err)
    return json({ error: 'failed' }, 500)
  }
})

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}
