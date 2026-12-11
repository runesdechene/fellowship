/**
 * QUOI     — les mains de L'explorateur : ce qu'il reste à chercher, le dépôt d'une proposition de
 *            festival dans `festival_propositions`, puis ce qu'Uriel décide dans la conversation.
 * POURQUOI — deux festivals par jour (Uriel, 11/12/2026) : les éditions 2027 des festivals connus
 *            d'abord, puis des festivals absents de la base. Uriel répond dans le tchat ; rien
 *            n'est en ligne avant son « oui ».
 * ATTENTION — une édition reprend la fiche de la précédente (ville, position, catégories, liens),
 *            pas son affiche : celle de l'an passé porte les dates de l'an passé. L'image est
 *            téléchargée, réduite et rangée dans `event-images`, comme à la création d'un festival.
 *            Jamais plus de deux propositions par jour.
 *
 *   node --env-file=.env scripts/explorateur.mts a-faire
 *   node --env-file=.env scripts/explorateur.mts proposer <fichier.json>
 *     { "fiche": { "previous_edition_id": "…", "start_date": "2027-…", "end_date": "2027-…" },
 *       "image": "https://…/affiche.jpg", "sources": ["https://…"] }
 *     ou, pour un festival absent : une fiche complète (name, city, department, start_date, end_date…).
 *   node --env-file=.env scripts/explorateur.mts rapport
 *   node --env-file=.env scripts/explorateur.mts corriger <id> <fichier.json>   (les champs qui changent, « image » compris)
 *   node --env-file=.env scripts/explorateur.mts valider <id>
 *   node --env-file=.env scripts/explorateur.mts refuser <id>
 *   (<id> : les premiers caractères suffisent, tels que les donne le rapport)
 */
import { readFileSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { lookup } from 'node:dns/promises'
import { createClient } from '@supabase/supabase-js'
import sharp from 'sharp'
import { locateCity } from '../apps/web-v2/src/lib/geocode.ts'

const PAR_JOUR = 2
const BUCKET = 'event-images'
const LARGEUR = 1200 // la même que l'affiche envoyée depuis l'app (lib/poster-upload.ts)
const POIDS_MAX = 15_000_000
// Ce qu'une édition reprend de la précédente ; l'affiche n'en est pas.
const REPRIS = 'name, description, city, department, country, address, registration_url, external_url, contact_email, tags, opening_hours, expected_attendance, stand_size, stand_price, latitude, longitude, geo_precision'

const url = process.env.VITE_SUPABASE_URL
const key = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!url || !key) throw new Error('VITE_SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY manquent (--env-file=.env)')
const db = createClient(url, key, { auth: { persistSession: false } })

type Fiche = Record<string, unknown> & { name?: string; city?: string; department?: string
  start_date?: string; end_date?: string; previous_edition_id?: string; image_url?: string }
type Proposition = { id: string; fiche: Fiche; sources: string[]; refusee_le: string | null; created_at: string }

function must<T>({ data, error }: { data: T | null; error: unknown }): T {
  if (error) throw error
  return data as T
}

const PRIVEE = /^(10\.|127\.|0\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.|::1$|::$|f[cd]|fe[89ab]|::ffff:(10|127|192\.168|169\.254)\.)/i

/** Une adresse https qui mène à Internet, jamais au PC ni au réseau local d'Uriel. */
async function chercherPublic(adresse: string): Promise<Response> {
  const cible = new URL(adresse)
  if (cible.protocol !== 'https:') throw new Error('Image : une adresse https est attendue.')
  const ips = await lookup(cible.hostname, { all: true })
  // shortcut: la résolution DNS précède le fetch (un rebinding reste possible), assez pour un script local.
  if (!ips.length || ips.some((ip) => PRIVEE.test(ip.address))) throw new Error('Image : adresse privée refusée.')
  return fetch(cible, { redirect: 'manual', signal: AbortSignal.timeout(20_000) })
}

/** Télécharge une image du web, la réduit et la range chez nous : un lien externe finit toujours par casser. */
async function rangerImage(source: string): Promise<string> {
  if (source.startsWith(`${url}/storage/`)) return source // déjà chez nous
  let reponse = await chercherPublic(source)
  // Chaque redirection est revérifiée : un site public ne doit pas renvoyer vers le réseau local.
  for (let saut = 0; reponse.status >= 300 && reponse.status < 400; saut++) {
    const suite = reponse.headers.get('location')
    if (!suite || saut === 3) throw new Error('Image : trop de redirections.')
    reponse = await chercherPublic(new URL(suite, reponse.url || source).href)
  }
  if (!reponse.ok) throw new Error(`Image : le site répond ${reponse.status}.`)
  if (!reponse.headers.get('content-type')?.startsWith('image/')) throw new Error("Image : ce lien n'est pas une image.")
  const brut = Buffer.from(await reponse.arrayBuffer())
  if (brut.length > POIDS_MAX) throw new Error('Image : plus de 15 Mo.')
  const webp = await sharp(brut).rotate().resize({ width: LARGEUR, withoutEnlargement: true }).webp({ quality: 80 }).toBuffer()
  const chemin = `${randomUUID()}.webp`
  const { error } = await db.storage.from(BUCKET).upload(chemin, webp, { contentType: 'image/webp' })
  if (error) throw error
  return db.storage.from(BUCKET).getPublicUrl(chemin).data.publicUrl
}

function lire(fichier: string) {
  return JSON.parse(readFileSync(fichier, 'utf8')) as { fiche?: Fiche; image?: string; sources?: string[] }
}

const minuit = new Date(new Date().toDateString()).toISOString()
const propositions = must(await db.from('festival_propositions')
  .select('id, fiche, sources, refusee_le, created_at').order('created_at')) as Proposition[]
const duJour = propositions.filter((p) => p.created_at >= minuit)
const enAttente = propositions.filter((p) => !p.refusee_le)
const dejaVus = new Set(propositions.map((p) => p.fiche.previous_edition_id).filter(Boolean))

/** La proposition en attente dont l'identifiant commence par `debut` : une seule, sinon erreur. */
function trouver(debut: string | undefined): Proposition {
  const trouvees = enAttente.filter((p) => debut && p.id.startsWith(debut))
  if (trouvees.length !== 1) throw new Error(`« ${debut} » ne désigne pas une seule proposition en attente.`)
  return trouvees[0]
}

const [commande, arg1, arg2] = process.argv.slice(2)

if (commande === 'a-faire') {
  // Les éditions 2026 publiques sans suite, ni proposée ni refusée ; les plus proches d'abord.
  const suites = must(await db.from('events').select('previous_edition_id').not('previous_edition_id', 'is', null))
  const ontSuite = new Set(suites.map((s) => s.previous_edition_id))
  const editions = must(await db.from('events')
    .select('id, name, city, start_date, end_date, external_url, registration_url')
    .eq('is_private', false).gte('start_date', '2026-01-01').lt('start_date', '2027-01-01')
    .order('start_date').order('id'))
    .filter((e) => !ontSuite.has(e.id) && !dejaVus.has(e.id))
  // Pour un festival absent : tout ce que la base connaît ou a déjà écarté, pour ne rien doubler.
  const connus = editions.length ? [] : [
    ...must(await db.from('events').select('name')).map((e) => e.name),
    ...propositions.map((p) => p.fiche.name).filter(Boolean),
  ]
  console.log(JSON.stringify({ reste_aujourdhui: PAR_JOUR - duJour.length, editions_2027_a_trouver: editions.length,
    prochaines: editions.slice(0, 15), connus }, null, 1))
} else if (commande === 'proposer' && arg1) {
  if (duJour.length >= PAR_JOUR) throw new Error(`Déjà ${PAR_JOUR} propositions aujourd'hui : on s'arrête.`)
  const { fiche: donnee = {}, image, sources } = lire(arg1)
  if (!sources?.length) throw new Error('Une proposition sans source est refusée.')
  let fiche: Fiche = donnee
  if (fiche.previous_edition_id) {
    if (dejaVus.has(fiche.previous_edition_id)) throw new Error('Cette édition est déjà proposée ou refusée.')
    // Jamais une fiche privée : elle deviendrait publique à la validation.
    const avant = must(await db.from('events').select(REPRIS).eq('id', fiche.previous_edition_id).eq('is_private', false).single())
    fiche = { ...avant, ...fiche }
  }
  for (const champ of ['name', 'city', 'department', 'start_date', 'end_date'] as const)
    if (!fiche[champ]) throw new Error(`Champ manquant : ${champ}`)
  if (fiche.end_date! < fiche.start_date!) throw new Error('La fin tombe avant le début.')
  const doublon = must(await db.from('events').select('id').ilike('name', fiche.name!.trim())
    .eq('start_date', fiche.start_date!).limit(1))
  if (doublon.length) throw new Error('Ce festival est déjà dans la base à cette date.')
  if (fiche.latitude == null) {
    const lieu = await locateCity(fiche.city!, fiche.department!)
    if (lieu) fiche = { ...fiche, ...lieu, geo_precision: 'city' }
  }
  if (image) fiche.image_url = await rangerImage(image)
  must(await db.from('festival_propositions').insert({ fiche, sources }).select('id'))
  console.log(`Proposé : ${fiche.name}, ${fiche.city}, du ${fiche.start_date} au ${fiche.end_date}${fiche.image_url ? ', avec image' : ', sans image'}.`)
} else if (commande === 'corriger' && arg1 && arg2) {
  const p = trouver(arg1)
  const { fiche: champs = {}, image, sources } = lire(arg2)
  const fiche = { ...p.fiche, ...champs, ...(image ? { image_url: await rangerImage(image) } : {}) }
  must(await db.from('festival_propositions')
    .update({ fiche, sources: [...p.sources, ...(sources ?? [])] }).eq('id', p.id).select('id'))
  console.log(`Corrigé : ${fiche.name}.`)
} else if (commande === 'valider' && arg1) {
  const p = trouver(arg1)
  const id = must(await db.rpc('valider_festival', { p_id: p.id }))
  const { data } = await db.from('events').select('slug').eq('id', id).single()
  console.log(`Publié : ${p.fiche.name} — https://flw.sh/evenements/${data?.slug ?? id}`)
} else if (commande === 'refuser' && arg1) {
  const p = trouver(arg1)
  must(await db.from('festival_propositions').update({ refusee_le: new Date().toISOString() }).eq('id', p.id).select('id'))
  console.log(`Refusé : ${p.fiche.name}. Il ne sera plus proposé.`)
} else if (commande === 'rapport') {
  console.log(`${enAttente.length} festival(s) attendent ta décision, dont ${duJour.filter((p) => !p.refusee_le).length} d'aujourd'hui.`)
  for (const p of enAttente) {
    const f = p.fiche
    console.log(`- [${p.id.slice(0, 8)}] ${f.name} (${f.city}, ${f.department}), du ${f.start_date} au ${f.end_date}` +
      `${f.previous_edition_id ? ', édition suivante' : ', nouveau'}, ${f.image_url ? `image : ${f.image_url}` : 'sans image'}` +
      `${f.registration_url ? `, inscriptions : ${f.registration_url}` : ''} — sources : ${p.sources.join(' ')}`)
  }
} else {
  throw new Error('Commandes : a-faire | proposer <fichier> | rapport | corriger <id> <fichier> | valider <id> | refuser <id>')
}
