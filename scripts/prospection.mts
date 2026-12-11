/**
 * QUOI     — le lot du Prospecteur : prépare en brouillons, avec le modèle « Connaissance » pour les
 *            gens qu'Uriel connaît et « Démarchage » pour les autres, les prochains premiers mails, jusqu'à dix
 *            en attente, et dit combien il en a posé.
 * POURQUOI — remplacer les dix mails par jour de Mathéo. Uriel les relit et les envoie depuis la page
 *            Prospection de l'admin, par prospect-send, sous son nom (11/12/2026).
 * ATTENTION — le texte est le modèle d'Uriel, rempli ici ; rien n'est écrit à la main. Un lot non
 *            envoyé ne s'empile pas : on complète jusqu'à dix, jamais plus.
 *
 *   node --env-file=.env scripts/prospection.mts
 */
import { createClient } from '@supabase/supabase-js'
import { fillTemplate, genderMissing, templateBody, templateValues } from '../apps/web-v2/src/lib/prospect-template.ts'

// Les modèles d'Uriel, par leur nom dans « Modèles et expéditeurs » : ceux qu'il connaît, et les autres.
const CONNAISSANCE = 'Premier contact - Connaissance - Uriel'
const DEMARCHAGE = 'Premier contact - Démarchage Festival (général)'
const EXPEDITEUR = 'uriel' // uriel@equipe.flw.sh : on ne prend pas les prospects suivis par un autre
const TAILLE_LOT = 10

const url = process.env.VITE_SUPABASE_URL
const key = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!url || !key) throw new Error('VITE_SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY manquent (--env-file=.env)')
const db = createClient(url, key, { auth: { persistSession: false } })

type Prospect = { id: string; name: string | null; gender: string | null; brand: string | null
  activity: string | null; city: string | null; source: string | null }

const { data: modeles, error: mErr } = await db.from('prospect_templates')
  .select('id, name, subject, body, body_feminine').is('archived_at', null)
if (mErr) throw mErr
// Le nom se compare sans les espaces des bords : un nom tapé dans l'admin peut en garder un.
function trouver(nom: string) {
  const m = modeles.find((t) => t.name.trim() === nom)
  if (!m) throw new Error(`Modèle « ${nom} » introuvable : Uriel doit le créer dans l'admin.`)
  return m
}
const connaissance = trouver(CONNAISSANCE)
const demarchage = trouver(DEMARCHAGE)
const modeleDe = (p: Prospect) => (/connaissance/i.test(p.source ?? '') ? connaissance : demarchage)

const { data: sender, error: sErr } = await db.from('prospect_senders')
  .select('user_id').eq('alias', EXPEDITEUR).eq('active', true).single()
if (sErr) throw sErr

const { data: deja, error: dErr } = await db.from('prospect_brouillons').select('prospect_id')
if (dErr) throw dErr
const manque = TAILLE_LOT - deja.length

if (manque <= 0) {
  console.log(`Rien à préparer : ${deja.length} brouillons attendent déjà sur la page Prospection.`)
} else {
  // Jamais contacté, joignable, pas déjà inscrit, pas suivi par un autre ; les plus anciens d'abord.
  const { data, error } = await db.from('prospects').select('id, name, gender, brand, activity, city, source')
    .not('email', 'is', null).is('unsubscribed_at', null).is('contacted_on', null)
    .eq('email_status', 'pas_envoye').is('user_id', null)
    .or(`owner_id.is.null,owner_id.eq.${sender.user_id}`)
    .order('created_at').order('id').limit(TAILLE_LOT * 3)
  if (error) throw error
  const pris = new Set(deja.map((d) => d.prospect_id))
  const lot = (data as Prospect[])
    .filter((p) => !pris.has(p.id) && !genderMissing(modeleDe(p), p.gender))
    .slice(0, manque)
    .map((p) => {
      const values = templateValues(p)
      const modele = modeleDe(p)
      return { prospect_id: p.id, template_id: modele.id, subject: fillTemplate(modele.subject, values),
        body: fillTemplate(templateBody(modele, p.gender), values) }
    })
  // Le prospect est unique dans la table : une seconde course ne double rien.
  const { error: iErr } = await db.from('prospect_brouillons').upsert(lot, { onConflict: 'prospect_id', ignoreDuplicates: true })
  if (iErr) throw iErr
  console.log(`${lot.length} brouillons préparés ; ${deja.length + lot.length} attendent sur la page Prospection.`)
}
