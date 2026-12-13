/**
 * QUOI     — le lot du Prospecteur : prépare en brouillons, avec le modèle « Démarchage », les prochains
 *            premiers mails, jusqu'à dix
 *            en attente, et dit combien il en a posé.
 * POURQUOI — remplacer les dix mails par jour de Mathéo. Uriel les relit et les envoie depuis la page
 *            Prospection de l'admin, par prospect-send, sous son nom (11/12/2026).
 * ATTENTION — le texte est le modèle d'Uriel, rempli ici ; rien n'est écrit à la main. Uriel passe
 *            une ligne en « Connaissance » sur la page s'il connaît la personne. Un lot non
 *            envoyé ne s'empile pas : on complète jusqu'à dix, jamais plus.
 *
 *   node --env-file=.env scripts/prospection.mts            le lot du jour
 *   node --env-file=.env scripts/prospection.mts reponses   les réponses d'hier, en lecture seule
 */
import { createClient } from '@supabase/supabase-js'
import { festivalOf, fillDraft, genderMissing } from '../apps/web-v2/src/lib/prospect-template.ts'

// Le modèle généraliste d'Uriel, par son nom dans « Modèles et expéditeurs ».
const DEMARCHAGE = 'Premier contact - Démarchage Festival (général)'
const EXPEDITEUR = 'uriel' // uriel@equipe.flw.sh : on ne prend pas les prospects suivis par un autre
const TAILLE_LOT = 10

const url = process.env.VITE_SUPABASE_URL
const key = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!url || !key) throw new Error('VITE_SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY manquent (--env-file=.env)')
const db = createClient(url, key, { auth: { persistSession: false } })

if (process.argv[2] === 'reponses') await reponses()
else await lot()

// Les vraies réponses depuis hier 0 h (Paris), puis les « Non classés » qui attendent encore.
// shortcut: la marque « absent du bureau » n'est pas gardée en base ; un prospect passe « repondu »
// sur une vraie réponse seulement (prospect-inbound), donc on ne garde que les siens. Un message
// automatique arrivé après une vraie réponse passe quand même : stocker la marque si ça gêne.
async function reponses() {
  const hier = new Date(Date.now() - 864e5).toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' })
  const [recues, nonClasses] = await Promise.all([
    db.from('prospect_messages').select('body_text, prospects!prospect_messages_prospect_id_fkey!inner(name, brand)')
      .eq('direction', 'in').eq('prospects.email_status', 'repondu')
      .gte('received_at', `${hier} 00:00:00 Europe/Paris`).order('received_at').order('id'),
    db.from('prospect_messages').select('from_email, body_text')
      .eq('direction', 'in').is('prospect_id', null).order('received_at').order('id'),
  ])
  if (recues.error) throw recues.error
  if (nonClasses.error) throw nonClasses.error

  const lignes = recues.data.map(({ body_text, prospects: p }) => {
    const qui = p.brand && p.brand !== p.name ? `${p.name ?? p.brand} (${p.brand})` : (p.name ?? p.brand)
    return `- ${qui} : « ${extrait(body_text)} »`
  })
  console.log(lignes.length
    ? [`${lignes.length} réponse${lignes.length > 1 ? 's' : ''} depuis hier :`, ...lignes].join('\n')
    : 'Aucune réponse depuis hier.')
  if (nonClasses.data.length) {
    console.log([`${nonClasses.data.length} non classé${nonClasses.data.length > 1 ? 's' : ''} à ranger (https://flw.sh/admin/prospects/non-classes) :`,
      ...nonClasses.data.map((m) => `- ${m.from_email} : « ${extrait(m.body_text)} »`)].join('\n'))
  }
}

// Le début du message, sur une ligne : sans le texte cité ni la signature du téléphone, coupé à 120 caractères.
function extrait(texte: string) {
  const propre = []
  for (const l of texte.split('\n')) {
    // L'en-tête de la citation (Gmail, Outlook) ou la signature du téléphone : le reste n'est pas d'eux.
    if (/^((Le |On ).*(a écrit|wrote)\s*:?|De ?:|From:|-{5,}|Envoyé (à partir )?de )/.test(l.trim())) break
    if (!l.trim().startsWith('>')) propre.push(l.trim())
  }
  const une = propre.join(' ').replace(/\s+/g, ' ').trim()
  return une.length > 120 ? `${une.slice(0, 119)}…` : une
}

async function lot() {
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
  const demarchage = trouver(DEMARCHAGE)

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
      .filter((p) => !pris.has(p.id) && !genderMissing(demarchage, p.gender))
      // Le modèle nomme le festival : on n'écrit pas à qui n'en a pas (une « Connaissance », par ex.).
      .filter((p) => !demarchage.body.includes('{festival}') || festivalOf(p.source) !== '')
      .slice(0, manque)
      .map((p) => {
        return { prospect_id: p.id, template_id: demarchage.id, ...fillDraft(demarchage, p) }
      })
    // Le prospect est unique dans la table : une seconde course ne double rien.
    const { error: iErr } = await db.from('prospect_brouillons').upsert(lot, { onConflict: 'prospect_id', ignoreDuplicates: true })
    if (iErr) throw iErr
    console.log(`${lot.length} brouillons préparés ; ${deja.length + lot.length} attendent sur la page Prospection.`)
  }
}
