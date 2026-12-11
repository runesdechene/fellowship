/**
 * QUOI     — les mains de L'explorateur : ce qu'il reste à chercher, et le dépôt d'une proposition
 *            de festival dans `festival_propositions`, qu'Uriel valide ou refuse dans l'admin.
 * POURQUOI — deux festivals par jour (Uriel, 11/12/2026) : les éditions 2027 des festivals connus
 *            d'abord, puis des festivals absents de la base. Rien n'est en ligne avant la validation.
 * ATTENTION — une édition reprend la fiche de la précédente (ville, position, catégories, liens) :
 *            l'agent ne donne que ce qui change. Jamais plus de deux propositions par jour.
 *
 *   node --env-file=.env scripts/explorateur.mts a-faire
 *   node --env-file=.env scripts/explorateur.mts proposer <fichier.json>
 *     { "fiche": { "previous_edition_id": "…", "start_date": "2027-…", "end_date": "2027-…" },
 *       "sources": ["https://…"] }
 *     ou, pour un festival absent : une fiche complète (name, city, department, start_date, end_date…).
 *   node --env-file=.env scripts/explorateur.mts rapport
 */
import { readFileSync } from 'node:fs'
import { createClient } from '@supabase/supabase-js'
import { locateCity } from '../apps/web-v2/src/lib/geocode.ts'

const PAR_JOUR = 2
// Ce qu'une édition reprend de la précédente.
const REPRIS = 'name, description, image_url, city, department, country, address, registration_url, external_url, contact_email, tags, opening_hours, expected_attendance, stand_size, stand_price, latitude, longitude, geo_precision'

const url = process.env.VITE_SUPABASE_URL
const key = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!url || !key) throw new Error('VITE_SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY manquent (--env-file=.env)')
const db = createClient(url, key, { auth: { persistSession: false } })

type Fiche = Record<string, unknown> & { name?: string; city?: string; department?: string
  start_date?: string; end_date?: string; previous_edition_id?: string }

function must<T>({ data, error }: { data: T | null; error: unknown }): T {
  if (error) throw error
  return data as T
}

const minuit = new Date(new Date().toDateString()).toISOString()
const propositions = must(await db.from('festival_propositions').select('fiche, sources, refusee_le, created_at'))
const duJour = propositions.filter((p) => p.created_at >= minuit)
const dejaVus = new Set(propositions.map((p) => (p.fiche as Fiche).previous_edition_id).filter(Boolean))

const [commande, fichier] = process.argv.slice(2)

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
    ...propositions.map((p) => (p.fiche as Fiche).name).filter(Boolean),
  ]
  console.log(JSON.stringify({ reste_aujourdhui: PAR_JOUR - duJour.length, editions_2027_a_trouver: editions.length,
    prochaines: editions.slice(0, 15), connus }, null, 1))
} else if (commande === 'proposer' && fichier) {
  if (duJour.length >= PAR_JOUR) throw new Error(`Déjà ${PAR_JOUR} propositions aujourd'hui : on s'arrête.`)
  const { fiche: donnee, sources } = JSON.parse(readFileSync(fichier, 'utf8')) as { fiche: Fiche; sources: string[] }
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
  must(await db.from('festival_propositions').insert({ fiche, sources }).select('id'))
  console.log(`Proposé : ${fiche.name}, ${fiche.city}, du ${fiche.start_date} au ${fiche.end_date}.`)
} else if (commande === 'rapport') {
  const attente = propositions.filter((p) => !p.refusee_le).length
  console.log(`Aujourd'hui : ${duJour.length} proposé(s) ; ${attente} attendent ta décision.`)
  for (const p of duJour) {
    const f = p.fiche as Fiche
    console.log(`- ${f.name} (${f.city}), du ${f.start_date} au ${f.end_date}${f.previous_edition_id ? ', édition suivante' : ', nouveau'} — ${p.sources.join(' ')}`)
  }
} else {
  throw new Error('Commandes : a-faire | proposer <fichier.json> | rapport')
}
