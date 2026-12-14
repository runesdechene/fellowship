/**
 * QUOI     — les éclaireurs du mois : les trois acteurs qui ont ajouté le plus de festivals publics
 *            depuis le 1er du mois, avec leur nom, leur image et leur vitrine.
 * POURQUOI — le podium de l'Explorer (maquette validée le 14/12/2026) remercie ceux qui
 *            remplissent la base.
 * ATTENTION — seules les fiches publiques comptent : une fiche privée ne dit pas qui l'a créée. Un
 *            festival validé par l'explorateur n'a pas de créateur, il ne compte pour personne.
 *            Le nom vient de `actor_public` (personnes et enseignes, rien de privé).
 */
import { must, supabase } from './supabase'

export interface Scout {
  actorId: string
  name: string
  avatarUrl: string | null
  /** La vitrine d'une enseigne ; une personne n'en a pas. */
  slug: string | null
  count: number
}

const PODIUM = 3

export async function fetchScouts(today: Date): Promise<Scout[]> {
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1)
  const rows = must(
    await supabase
      .from('events')
      .select('created_by_actor')
      .eq('is_private', false)
      .not('created_by_actor', 'is', null)
      .gte('created_at', monthStart.toISOString()),
  )
  const counts = new Map<string, number>()
  for (const { created_by_actor: actor } of rows) {
    if (actor) counts.set(actor, (counts.get(actor) ?? 0) + 1)
  }
  const ranked = [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
  const top = ranked.slice(0, PODIUM)
  if (top.length === 0) return []

  const profiles = must(
    await supabase
      .from('actor_public')
      .select('actor_id, label, avatar_url, public_slug')
      .in(
        'actor_id',
        top.map(([id]) => id),
      ),
  )
  return top.flatMap(([actorId, count]) => {
    const profile = profiles.find((row) => row.actor_id === actorId)
    if (!profile?.label) return []
    return [
      {
        actorId,
        name: profile.label,
        avatarUrl: profile.avatar_url,
        slug: profile.public_slug,
        count,
      },
    ]
  })
}
