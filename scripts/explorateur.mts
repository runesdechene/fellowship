/**
 * QUOI     — les mains de L'explorateur : ce qu'il reste à chercher, le dépôt d'une proposition de
 *            festival dans `festival_propositions`, puis ce qu'Uriel décide dans la conversation.
 * POURQUOI — deux festivals par jour (Uriel, 11/12/2026) : les éditions 2027 des festivals connus
 *            d'abord, puis des festivals absents de la base. Uriel répond dans le tchat ; rien
 *            n'est en ligne avant son « oui ».
 * ATTENTION — une édition reprend la fiche de la précédente (ville, position, catégories, liens).
 *            Aucune image (Uriel, 11/12/2026) : l'affiche de l'an passé porte de fausses dates, celle
 *            de 2027 n'existe pas encore, une photo ne vaut pas une affiche. Jamais plus de deux
 *            propositions par jour. Un festival peut déjà être dans la base sous un nom voisin et sans
 *            lien avec l'édition d'avant (Play Azur, 12/12/2026) : voir `memeFestival`.
 *
 *   node --env-file=.env scripts/explorateur.mts a-faire
 *   node --env-file=.env scripts/explorateur.mts proposer <fichier.json>
 *     { "fiche": { "previous_edition_id": "…", "start_date": "2027-…", "end_date": "2027-…" },
 *       "sources": ["https://…"] }
 *     ou, pour un festival absent : une fiche complète (name, city, department, start_date, end_date…).
 *   node --env-file=.env scripts/explorateur.mts rapport
 *   node --env-file=.env scripts/explorateur.mts corriger <id> <fichier.json>   (les champs qui changent)
 *   node --env-file=.env scripts/explorateur.mts valider <id>
 *   node --env-file=.env scripts/explorateur.mts refuser <id>
 *   (<id> : les premiers caractères suffisent, tels que les donne le rapport)
 */
import { readFileSync } from 'node:fs'
import { createClient } from '@supabase/supabase-js'
import { locateCity } from '../apps/web-v2/src/lib/geocode.ts'

const PAR_JOUR = 2
// Ce qu'une édition reprend de la précédente ; l'affiche n'en est pas.
const REPRIS = 'name, description, city, department, country, address, registration_url, external_url, contact_email, tags, opening_hours, expected_attendance, stand_size, stand_price, latitude, longitude, geo_precision'

const url = process.env.VITE_SUPABASE_URL
const key = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!url || !key) throw new Error('VITE_SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY manquent (--env-file=.env)')
const db = createClient(url, key, { auth: { persistSession: false } })

type Fiche = Record<string, unknown> & { name?: string; city?: string; department?: string
  start_date?: string; end_date?: string; previous_edition_id?: string }
type Proposition = { id: string; fiche: Fiche; sources: string[]; refusee_le: string | null; created_at: string }

function must<T>({ data, error }: { data: T | null; error: unknown }): T {
  if (error) throw error
  return data as T
}

function lire(fichier: string) {
  const lu = JSON.parse(readFileSync(fichier, 'utf8')) as { fiche?: Fiche; sources?: string[] }
  // Des champs à plat seraient ignorés sans un mot : le 13/12, une correction s'est perdue ainsi.
  if (!lu.fiche) throw new Error(`${fichier} : les champs vont sous "fiche", ex. {"fiche": {"name": "…"}}.`)
  const { image_url: _sansImage, ...fiche } = lu.fiche // aucune image, même glissée dans la fiche
  return { fiche, sources: lu.sources }
}

type Evenement = { slug: string | null; name: string; city: string; department: string; start_date: string; end_date: string }

const nomSimple = (nom: string) => nom.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/\b20\d\d\b/g, '').replace(/[^a-z0-9]/g, '')
/** Le même festival, à l'année, aux accents et à la ponctuation près. */
const memeFestival = (a: Fiche, b: Evenement) =>
  nomSimple(a.name ?? '') === nomSimple(b.name) && a.department === b.department

/** Les fiches publiques aux mêmes dates : le même festival (un doublon), ou un autre dans la même ville (à vérifier). */
async function memesDates(f: Fiche): Promise<{ doublon?: Evenement; memeVille: Evenement[] }> {
  const fiches = must(await db.from('events').select('slug, name, city, department, start_date, end_date')
    .eq('is_private', false).lte('start_date', f.end_date!).gte('end_date', f.start_date!).order('start_date').order('id')) as Evenement[]
  return {
    doublon: fiches.find((e) => memeFestival(f, e)),
    memeVille: fiches.filter((e) => e.department === f.department && nomSimple(e.city) === nomSimple(f.city ?? '')),
  }
}

async function refuserDoublon(f: Fiche) {
  const { doublon } = await memesDates(f)
  if (doublon) throw new Error(`Ce festival est déjà dans la base à ces dates : https://flw.sh/evenements/${doublon.slug}`)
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
  // Une suite peut exister sans être reliée à l'édition d'avant.
  const suivantes = must(await db.from('events').select('slug, name, city, department, start_date, end_date')
    .eq('is_private', false).gte('start_date', '2027-01-01').order('start_date').order('id')) as Evenement[]
  const unAnApres = (avant: string, apres: string) => Math.abs((Date.parse(apres) - Date.parse(avant)) / 86_400_000 - 365) < 90
  const editions = must(await db.from('events')
    .select('id, name, city, department, start_date, end_date, external_url, registration_url')
    .eq('is_private', false).gte('start_date', '2026-01-01').lt('start_date', '2027-01-01')
    .order('start_date').order('id'))
    .filter((e) => !ontSuite.has(e.id) && !dejaVus.has(e.id) && !suivantes.some((s) => memeFestival(e, s) && unAnApres(e.start_date, s.start_date)))
  // Pour un festival absent : tout ce que la base connaît ou a déjà écarté, pour ne rien doubler.
  const connus = editions.length ? [] : [
    ...must(await db.from('events').select('name')).map((e) => e.name),
    ...propositions.map((p) => p.fiche.name).filter(Boolean),
  ]
  console.log(JSON.stringify({ reste_aujourdhui: PAR_JOUR - duJour.length, editions_2027_a_trouver: editions.length,
    prochaines: editions.slice(0, 15), connus }, null, 1))
} else if (commande === 'proposer' && arg1) {
  if (duJour.length >= PAR_JOUR) throw new Error(`Déjà ${PAR_JOUR} propositions aujourd'hui : on s'arrête.`)
  const { fiche: donnee, sources } = lire(arg1)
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
  await refuserDoublon(fiche)
  if (fiche.latitude == null) {
    const lieu = await locateCity(fiche.city!, fiche.department!)
    if (lieu) fiche = { ...fiche, ...lieu, geo_precision: 'city' }
  }
  must(await db.from('festival_propositions').insert({ fiche, sources }).select('id'))
  console.log(`Proposé : ${fiche.name}, ${fiche.city}, du ${fiche.start_date} au ${fiche.end_date}.`)
} else if (commande === 'corriger' && arg1 && arg2) {
  const { fiche: champs, sources } = lire(arg2)
  const p = trouver(arg1)
  const fiche = { ...p.fiche, ...champs }
  must(await db.from('festival_propositions')
    .update({ fiche, sources: [...p.sources, ...(sources ?? [])] }).eq('id', p.id).select('id'))
  console.log(`Corrigé : ${fiche.name}.`)
} else if (commande === 'valider' && arg1) {
  const p = trouver(arg1)
  await refuserDoublon(p.fiche) // un exposant a pu l'ajouter depuis la proposition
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
    const { doublon, memeVille } = await memesDates(f)
    const proches = doublon ? [doublon] : memeVille
    console.log(`- [${p.id.slice(0, 8)}] ${f.name} (${f.city}, ${f.department}), du ${f.start_date} au ${f.end_date}` +
      `${f.previous_edition_id ? ', édition suivante' : ', nouveau'}` +
      `${f.registration_url ? `, inscriptions : ${f.registration_url}` : ''} — sources : ${p.sources.join(' ')}` +
      `${proches.length ? ` — DOUBLON POSSIBLE, déjà en ligne aux mêmes dates : ${proches.map((e) => `${e.name} https://flw.sh/evenements/${e.slug}`).join(' ; ')}` : ''}`)
  }
} else {
  throw new Error('Commandes : a-faire | proposer <fichier> | rapport | corriger <id> <fichier> | valider <id> | refuser <id>')
}
