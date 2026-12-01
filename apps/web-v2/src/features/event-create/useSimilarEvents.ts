/**
 * QUOI     — cherche les événements au nom proche pendant la saisie (RPC search_similar_events).
 * POURQUOI — éviter les doublons : chercher d'abord, créer seulement si rien n'existe.
 */
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'

export interface SimilarEvent {
  id: string
  name: string
  city: string
  department: string
  startDate: string
  endDate: string
  imageUrl: string | null
  /** Peut manquer : la colonne est facultative, même si le type rendu par la fonction le cache. */
  tags: string[] | null
  /** Les enseignes inscrites (« Inscrit » ou « Confirmé »). */
  exhibitors: number
}

/** En dessous, la recherche rendrait n'importe quoi. */
const MIN_LENGTH = 3

/** On laisse le temps de finir de taper avant d'interroger la base. */
const DEBOUNCE_MS = 400

/**
 * Les événements déjà présents qui ressemblent au nom saisi.
 *
 * S'appuie sur `search_similar_events`, qui compare par trigrammes — donc
 * tolérante aux fautes et aux formulations différentes. C'est ce qui évite
 * qu'un même festival soit créé trois fois sous trois orthographes.
 */
export function useSimilarEvents(
  name: string,
  enabled: boolean,
): { rows: SimilarEvent[]; upToDate: boolean } {
  // Le résultat est gardé AVEC la recherche qui l'a produit. La liste reste affichée pendant la
  // recherche suivante (sinon elle clignote) ; `upToDate` dit si elle répond au nom actuel.
  const [result, setResult] = useState<{ query: string; rows: SimilarEvent[] }>({
    query: '',
    rows: [],
  })

  const query = name.trim()
  const active = enabled && query.length >= MIN_LENGTH

  useEffect(() => {
    // Rien à chercher : l'état vide est dérivé plus bas, pas posé ici.
    if (!active) return

    let cancelled = false
    async function search() {
      // Une aide à la saisie, pas une donnée : si la recherche échoue, on ne propose rien et la
      // création continue. C'est le seul endroit de la V2 où une erreur est volontairement tue.
      const { data } = await supabase.rpc('search_similar_events', {
        search_name: query,
      })
      // Un échec ne rend pas « aucun semblable » : le lien déjà choisi ne doit pas tomber.
      if (cancelled || !data) return
      const rows = data
      setResult({
        query,
        rows: rows.map((row) => ({
          id: row.id,
          name: row.name,
          city: row.city,
          department: row.department,
          startDate: row.start_date,
          endDate: row.end_date,
          imageUrl: row.image_url || null,
          tags: row.tags,
          exhibitors: row.exhibitors,
        })),
      })
    }
    const timer = setTimeout(() => void search(), DEBOUNCE_MS)

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [query, active])

  return { rows: active ? result.rows : [], upToDate: active && result.query === query }
}
