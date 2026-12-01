/**
 * QUOI     — sur quelle date l'exposant peut donner son avis depuis cette fiche : la sienne une
 *            fois passée ; avant cela, l'édition précédente.
 * POURQUOI — Uriel, 01/12/2026 : depuis la nouvelle édition, on raconte celle qu'on a vécue.
 *            L'avis reste enregistré sur la date vécue.
 * ATTENTION — il faut y avoir été « Inscrit » (la base refuse les autres). Une lecture qui échoue
 *            ne propose rien : la fiche reste lisible sans ce lien.
 */
import { useEffect, useState } from 'react'
import { daysUntil, parseSqlDate } from '@/lib/dates'
import { supabase } from '@/lib/supabase'

export interface ReviewedDate {
  eventId: string
  slug: string
  year: number
  past: boolean
  status: string | null
  previousId: string | null
}

export interface ReviewTarget {
  eventId: string
  /** Ce que l'adresse de la page d'écriture attend : le slug, ou l'identifiant. */
  key: string
  year: number
}

export function useReviewTarget(
  { eventId, slug, year, past, status, previousId }: ReviewedDate,
  actorId: string | null | undefined,
): ReviewTarget | null {
  const [previous, setPrevious] = useState<(ReviewTarget & { actorId: string }) | null>(null)

  useEffect(() => {
    if (past || !previousId || !actorId) return
    let cancelled = false
    async function load(id: string, actor: string) {
      const { data } = await supabase
        .from('participations')
        .select('events!inner(start_date, end_date)')
        .eq('actor_id', actor)
        .eq('event_id', id)
        .eq('status', 'inscrit')
        .maybeSingle()
      if (cancelled || !data) return
      if (daysUntil(parseSqlDate(data.events.end_date)) >= 0) return
      const lived = parseSqlDate(data.events.start_date).getFullYear()
      setPrevious({ actorId: actor, eventId: id, key: id, year: lived })
    }
    void load(previousId, actorId)
    return () => {
      cancelled = true
    }
  }, [past, previousId, actorId])

  if (past) return status === 'inscrit' ? { eventId, key: slug, year } : null
  // Un résultat chargé pour une autre fiche ou une autre enseigne ne s'affiche jamais.
  return previous && previous.eventId === previousId && previous.actorId === actorId
    ? previous
    : null
}
