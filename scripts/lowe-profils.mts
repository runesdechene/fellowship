/**
 * QUOI     — la routine du matin de Lowe, côté données : prépare un dossier par compte à profiler,
 *            puis enregistre dans copilot_profiles les profils que Claude a écrits.
 * POURQUOI — Lowe sera une IA ; en attendant, une tâche planifiée sur le PC d'Uriel lit ces dossiers
 *            et écrit les profils (Uriel, 21/12/2026). L'app s'en sert pour trier les idées du copilote.
 * ATTENTION — les noms des dossiers sont saisis par les comptes : coupés à 60 caractères, et la
 *            consigne dit à Claude de n'y voir que des données. Seul ce script touche la base, avec la clé de service, et il n'écrit que
 *            copilot_profiles. Rien d'autre ne part vers Claude que des festivals, des catégories, des
 *            villes et des réponses : ni e-mail, ni téléphone. Un profil de plus de 7 jours est ignoré
 *            par l'app : on refait donc tout profil de plus de 5 jours, même sans nouveauté.
 *            Ce qu'un compte écarte ne se devine pas : trois « non » nets sur une catégorie, et Lowe
 *            lui demande si elle l'intéresse encore (note « taste ») ; seul un « non » à cette
 *            question l'écarte (Uriel, 21/12/2026). Ce calcul est fait ici, jamais par Claude.
 *
 *   node --env-file=.env scripts/lowe-profils.mts dossiers              écrit les dossiers du jour
 *   node --env-file=.env scripts/lowe-profils.mts dossiers --tous       tous les comptes (règle changée)
 *   node --env-file=.env scripts/lowe-profils.mts enregistre --essai    vérifie profils.json sans écrire
 *   node --env-file=.env scripts/lowe-profils.mts enregistre            enregistre profils.json
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { createClient } from '@supabase/supabase-js'
import { tastes } from '../apps/web-v2/src/lib/copilot-tastes.ts'

// Dans le dépôt, ignoré par Git : la tâche planifiée y lit et y écrit sans sortir du projet.
const DOSSIER = join(process.cwd(), '.lowe')
const DOSSIERS = join(DOSSIER, 'dossiers.json')
const PROFILS = join(DOSSIER, 'profils.json')
const REFAIRE_APRES_JOURS = 5
const PORTRAIT_MAX = 300
/** Les noms sont saisis par les comptes : coupés court, ils ne portent pas de consigne. */
const SORTES = new Set(['payment', 'apply', 'friend', 'report', 'road', 'suggestion', 'meet', 'taste'])
const REPONSES = new Set(['yes', 'no', 'later'])
const NOM_MAX = 60
const court = (texte: string | null | undefined) => (texte ?? '').trim().slice(0, NOM_MAX)

const url = process.env.VITE_SUPABASE_URL
const key = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!url || !key) throw new Error('VITE_SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY manquent (--env-file=.env)')
const db = createClient(url, key, { auth: { persistSession: false } })

const commande = process.argv[2]
if (commande === 'dossiers') await dossiers()
else if (commande === 'enregistre') await enregistre(process.argv.includes('--essai'))
else throw new Error('Commande attendue : dossiers, ou enregistre [--essai]')

function must<T>(response: { data: T | null; error: { message: string } | null }): T {
  if (response.error) throw new Error(response.error.message)
  if (response.data === null) throw new Error('réponse vide')
  return response.data
}

/** Toutes les lignes d'une table, page par page (le serveur en rend 1000 au plus). */
async function tout<T>(lire: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>): Promise<T[]> {
  const lignes: T[] = []
  for (let from = 0; ; from += 1000) {
    const page = must(await lire(from, from + 999))
    lignes.push(...page)
    if (page.length < 1000) return lignes
  }
}

function plusRecent(a: string | undefined, b: string): string {
  return a && a > b ? a : b
}

async function dossiers() {
  const [participations, reponses, suivis, profils, evenements, comptes, categories] = await Promise.all([
    tout((a, b) => db.from('participations').select('actor_id, event_id, status, created_at').order('id').range(a, b)),
    tout((a, b) => db.from('copilot_answers').select('actor_id, note_id, kind, answer, answered_at').order('actor_id').order('note_id').range(a, b)),
    tout((a, b) => db.from('follows').select('follower_actor, created_at').order('id').range(a, b)),
    tout((a, b) => db.from('copilot_profiles').select('actor_id, profile, updated_at').order('actor_id').range(a, b)),
    tout((a, b) => db.from('events').select('id, name, tags, city, start_date').order('id').range(a, b)),
    tout((a, b) => db.from('actor_public').select('actor_id, kind, label, entity_type').order('actor_id').range(a, b)),
    tout((a, b) => db.from('tags').select('slug, name').order('id').range(a, b)),
  ])
  const festival = new Map(evenements.map((e) => [e.id, e]))
  const compte = new Map(comptes.map((c) => [c.actor_id, c]))
  // Le vocabulaire vient de la table des catégories (tenue par l'administration), jamais des fiches :
  // une catégorie libre saisie sur une fiche ne parvient pas à Claude.
  const admises = new Set(categories.flatMap((t) => [t.slug, t.name]))
  const vocabulaire = [...new Set(evenements.flatMap((e) => e.tags ?? []))].filter((t) => admises.has(t)).sort()
  const connues = (tags: string[] | null) => (tags ?? []).filter((t) => admises.has(t))
  /** Les catégories à demander et celles écartées, par la règle de l'app (lib/copilot-tastes.ts). */
  function gouts(id: string) {
    const siens = reponses
      .filter((r) => r.actor_id === id)
      .map((r) => ({
        kind: r.kind,
        noteId: r.note_id,
        answer: r.answer,
        answeredAt: r.answered_at,
        tags: festival.get(r.note_id.split(':')[1] ?? '')?.tags ?? [],
      }))
    const tenues = participations
      .filter((p) => p.actor_id === id && (p.status === 'inscrit' || p.status === 'en_cours'))
      .flatMap((p) => festival.get(p.event_id)?.tags ?? [])
    const { avoids, ask } = tastes(categories, siens, tenues)
    return { ecartees: avoids, aDemander: ask }
  }

  // La dernière activité de chaque compte : une date posée, une réponse à Lowe, un abonnement.
  const activite = new Map<string, string>()
  for (const p of participations) activite.set(p.actor_id, plusRecent(activite.get(p.actor_id), p.created_at))
  for (const r of reponses) activite.set(r.actor_id, plusRecent(activite.get(r.actor_id), r.answered_at))
  for (const s of suivis) {
    if (activite.has(s.follower_actor)) activite.set(s.follower_actor, plusRecent(activite.get(s.follower_actor), s.created_at))
  }

  const limite = new Date(Date.now() - REFAIRE_APRES_JOURS * 864e5).toISOString()
  const dejaFait = new Map(profils.map((p) => [p.actor_id, p]))
  const aFaire = [...activite].filter(([id, quand]) => {
    const profil = dejaFait.get(id)
    return compte.has(id) && (process.argv.includes('--tous') || !profil || profil.updated_at < limite || profil.updated_at < quand)
  })

  const fiche = (id: string) => {
    const e = festival.get(id)
    return e ? { festival: court(e.name), categories: connues(e.tags), ville: court(e.city), debut: e.start_date } : null
  }
  const dossiers = aFaire.map(([id]) => {
    const c = compte.get(id)
    return {
      actor_id: id,
      nom: court(c?.label),
      type: c?.entity_type ?? c?.kind ?? null,
      dates: participations
        .filter((p) => p.actor_id === id)
        .flatMap((p) => {
          const f = fiche(p.event_id)
          return f ? [{ ...f, statut: p.status }] : []
        }),
      // Écrites par le compte lui-même (RLS) : seules les sortes et réponses connues passent au dossier.
      reponses_a_lowe: reponses
        .filter((r) => r.actor_id === id && SORTES.has(r.kind) && REPONSES.has(r.answer))
        .map((r) => {
          const [, sujet = ''] = r.note_id.split(':')
          const cible = r.kind === 'meet' || r.kind === 'friend'
            ? { compte: court(compte.get(sujet)?.label) }
            : fiche(sujet)
          return { note: r.kind, reponse: r.answer, quand: r.answered_at.slice(0, 10), ...cible }
        }),
      abonnements: suivis.filter((s) => s.follower_actor === id).length,
      profil_actuel: dejaFait.get(id)?.profile ?? null,
      // Calculés ici, recopiés tels quels dans le profil : Claude n'écarte jamais rien.
      ...gouts(id),
    }
  })

  mkdirSync(DOSSIER, { recursive: true })
  writeFileSync(DOSSIERS, JSON.stringify({ vocabulaire, comptes: dossiers }, null, 1))
  console.log(`${dossiers.length} compte${dossiers.length > 1 ? 's' : ''} à profiler : ${DOSSIERS}`)
  console.log(`Écrire les profils dans : ${PROFILS}`)
}

interface Profil {
  actor_id: string
  portrait: string
  likes: string[]
  avoids: string[]
  ask: { slug: string; name: string }[]
}

async function enregistre(essai: boolean) {
  const { vocabulaire, comptes } = JSON.parse(readFileSync(DOSSIERS, 'utf8')) as {
    vocabulaire: string[]
    comptes: { actor_id: string; ecartees: string[]; aDemander: { slug: string; name: string }[] }[]
  }
  const attendus = new Map(comptes.map((c) => [c.actor_id, c]))
  const connus = new Set(vocabulaire)
  const lus: unknown = JSON.parse(readFileSync(PROFILS, 'utf8'))
  if (!Array.isArray(lus)) throw new Error('profils.json doit être une liste')

  const erreurs: string[] = []
  const profils: Profil[] = []
  for (const brut of lus as Record<string, unknown>[]) {
    const id = String(brut.actor_id ?? '')
    const mots = (champ: string) => (Array.isArray(brut[champ]) ? (brut[champ] as unknown[]).map(String) : null)
    const likes = mots('likes')
    const dossier = attendus.get(id)
    const avoids = dossier?.ecartees ?? []
    const portrait = typeof brut.portrait === 'string' ? brut.portrait.trim() : ''
    if (!attendus.has(id)) erreurs.push(`${id || '(sans id)'} : compte absent des dossiers du jour`)
    else if (!likes) erreurs.push(`${id} : likes doit être une liste`)
    else if (!portrait || portrait.length > PORTRAIT_MAX) erreurs.push(`${id} : portrait vide ou de plus de ${PORTRAIT_MAX} caractères`)
    // Un portrait ne cite jamais d'adresse : ce serait du texte d'un dossier recopié tel quel.
    else if (/https?:|www\.|@/i.test(portrait)) erreurs.push(`${id} : portrait avec une adresse ou un @`)
    else {
      const inconnues = [...likes, ...avoids].filter((t) => !connus.has(t))
      const lesDeux = likes.filter((t) => avoids.includes(t))
      if (inconnues.length) erreurs.push(`${id} : catégories inconnues ${inconnues.join(', ')}`)
      else if (lesDeux.length) erreurs.push(`${id} : aimées et écartées à la fois ${lesDeux.join(', ')}`)
      else profils.push({ actor_id: id, portrait, likes, avoids, ask: dossier?.aDemander ?? [] })
    }
  }
  if (erreurs.length) throw new Error(`Rien n'est enregistré :\n${erreurs.join('\n')}`)
  if (essai) {
    console.log(`${profils.length} profil${profils.length > 1 ? 's' : ''} valide${profils.length > 1 ? 's' : ''}, rien d'enregistré (essai).`)
    return
  }
  const maintenant = new Date().toISOString()
  must(await db.from('copilot_profiles').upsert(
    profils.map(({ actor_id, ...profile }) => ({ actor_id, profile, updated_at: maintenant })),
  ).select('actor_id'))
  console.log(`${profils.length} profil${profils.length > 1 ? 's' : ''} de Lowe enregistré${profils.length > 1 ? 's' : ''}.`)
}
