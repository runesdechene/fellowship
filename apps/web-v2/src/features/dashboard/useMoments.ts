/**
 * QUOI     — les moments de l'acteur actif : ceux de ses abonnements avec les dernières arrivées,
 *            ou toute la plateforme quand ses abonnements n'ont rien à montrer ; et Suivre.
 * POURQUOI — la rangée ne doit pas rester vide : beaucoup d'exposants ne suivent encore personne
 *            (Uriel, 01/12/2026).
 * ATTENTION — la rangée ne se relit PAS après un Suivre : un premier abonnement la ferait changer
 *            sous les yeux. Une lecture ratée tait la rangée, comme « Pour toi ».
 */
import { useCallback, useEffect, useState } from 'react'
import { followAccount } from '@/features/community/followAccount'
import { readFeed, type FeedScope } from '@/lib/community'
import { toMoments, withArrivals, type Moment } from '@/lib/moments'
import { must, supabase } from '@/lib/supabase'

/** Assez de lignes pour remplir la rangée après les regroupements. */
const LINES = 60

interface Moments {
  scope: FeedScope
  moments: Moment[]
  followed: Set<string>
}

async function loadMoments(actorId: string): Promise<Moments> {
  const feed = async (scope: FeedScope) =>
    readFeed(
      must(
        await supabase.rpc('community_feed', { p_actor: actorId, p_limit: LINES, p_scope: scope }),
      ),
    )
  const [follows, network, platform] = await Promise.all([
    supabase.from('follows').select('following_actor').eq('follower_actor', actorId),
    feed('reseau'),
    feed('plateforme'),
  ])
  const followed = new Set(must(follows).map((row) => row.following_actor))
  const mine = toMoments(network).length > 0
  return {
    scope: mine ? 'reseau' : 'plateforme',
    moments: toMoments(mine ? withArrivals(network, platform) : platform),
    followed,
  }
}

export function useMoments(actorId: string | undefined) {
  const [data, setData] = useState<Moments | null>(null)

  useEffect(() => {
    if (!actorId) return
    let cancelled = false
    async function run(id: string) {
      let next: Moments | null
      try {
        next = await loadMoments(id)
      } catch {
        next = null
      }
      if (cancelled) return
      setData(next)
    }
    void run(actorId)
    return () => {
      cancelled = true
    }
  }, [actorId])

  const follow = useCallback(
    async (id: string) => (actorId ? followAccount(actorId, id, true) : false),
    [actorId],
  )

  return { data, follow }
}
