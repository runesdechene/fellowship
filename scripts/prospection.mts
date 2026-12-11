/**
 * QUOI     — le lot du Prospecteur : `lot` montre les prochains mails, `envoyer <id…>` les envoie.
 * POURQUOI — remplacer les dix mails par jour de Mathéo. L'agent prépare, Uriel valide dans le canal
 *            Prospectage, puis l'envoi passe par prospect-send, au nom d'Uriel, comme depuis l'admin.
 * ATTENTION — le texte vient du modèle d'Uriel, rempli ici à l'identique au moment de montrer et au
 *            moment d'envoyer : ce qu'il a validé est ce qui part. La clé de service reste dans `.env`.
 *
 *   node --env-file=.env scripts/prospection.mts lot
 *   node --env-file=.env scripts/prospection.mts envoyer <id> <id> …
 */
import { createClient } from '@supabase/supabase-js'
import { fillTemplate, genderMissing, templateBody, templateValues } from '../apps/web-v2/src/lib/prospect-template.ts'

const MODELE = 'Premier contact - Uriel' // le modèle d'Uriel, par son nom dans « Modèles et expéditeurs »
const EXPEDITEUR = 'uriel' // uriel@equipe.flw.sh
const TAILLE_LOT = 10

const url = process.env.VITE_SUPABASE_URL
const key = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!url || !key) throw new Error('VITE_SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY manquent (--env-file=.env)')
const db = createClient(url, key, { auth: { persistSession: false } })

const COLONNES = 'id, name, gender, brand, activity, city, source, email'

async function modele() {
  const { data, error } = await db.from('prospect_templates')
    .select('id, subject, body, body_feminine').eq('name', MODELE).is('archived_at', null).maybeSingle()
  if (error) throw error
  if (!data) throw new Error(`Modèle « ${MODELE} » introuvable : Uriel doit le créer dans l'admin.`)
  return data
}

async function expediteur(): Promise<string> {
  const { data, error } = await db.from('prospect_senders')
    .select('user_id').eq('alias', EXPEDITEUR).eq('active', true).single()
  if (error) throw error
  return data.user_id
}

type Prospect = { id: string; name: string | null; gender: string | null; brand: string | null
  activity: string | null; city: string | null; source: string | null; email: string | null }

function remplir(m: Awaited<ReturnType<typeof modele>>, p: Prospect) {
  const values = templateValues(p)
  return { subject: fillTemplate(m.subject, values), body: fillTemplate(templateBody(m, p.gender), values) }
}

async function lot() {
  const [m, moi] = await Promise.all([modele(), expediteur()])
  // Jamais contacté, joignable, pas déjà inscrit, et pas suivi par un autre ; les plus anciens d'abord.
  const { data, error } = await db.from('prospects').select(COLONNES)
    .not('email', 'is', null).is('unsubscribed_at', null).is('contacted_on', null)
    .eq('email_status', 'pas_envoye').is('user_id', null)
    .or(`owner_id.is.null,owner_id.eq.${moi}`)
    .order('created_at').order('id').limit(TAILLE_LOT * 3)
  if (error) throw error
  const prets = (data as Prospect[]).filter((p) => !genderMissing(m, p.gender)).slice(0, TAILLE_LOT)
  const { count } = await db.from('prospects').select('id', { count: 'exact', head: true })
    .not('email', 'is', null).is('contacted_on', null).is('unsubscribed_at', null).is('user_id', null)
  console.log(JSON.stringify({
    modele: MODELE, restants: count,
    // Le texte entier une fois, sur le premier ; chaque ligne n'en montre que ce qui change.
    exemple: prets[0] ? remplir(m, prets[0]) : null,
    lot: prets.map((p) => ({ id: p.id, email: p.email, prenom: templateValues(p).prénom, marque: p.brand,
      source: p.source, objet: remplir(m, p).subject })),
  }, null, 2))
}

async function envoyer(ids: string[]) {
  const [m, moi] = await Promise.all([modele(), expediteur()])
  const { data, error } = await db.from('prospects').select(COLONNES).in('id', ids)
  if (error) throw error
  for (const id of ids) {
    const p = (data as Prospect[]).find((x) => x.id === id)
    if (!p) { console.log(`${id} : introuvable`); continue }
    const res = await fetch(`${url}/functions/v1/prospect-send`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, apikey: key!, 'Content-Type': 'application/json' },
      body: JSON.stringify({ prospectId: id, templateId: m.id, asUserId: moi, ...remplir(m, p) }),
    })
    const out = await res.json().catch(() => ({}))
    console.log(`${p.email} : ${res.ok ? 'parti' : `refusé (${JSON.stringify(out)})`}`)
    // Un refus du serveur (clé, Resend) arrête le lot : mieux vaut un lot à moitié qu'une série d'échecs.
    if (!res.ok && res.status !== 400 && res.status !== 409) process.exit(1)
  }
}

const [commande, ...args] = process.argv.slice(2)
if (commande === 'lot') await lot()
else if (commande === 'envoyer' && args.length) await envoyer(args)
else console.log('Usage : lot | envoyer <id> <id> …')
