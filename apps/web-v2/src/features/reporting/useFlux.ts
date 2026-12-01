/**
 * QUOI     — charge la page Flux d'un mois, par la fonction `reporting-flux`.
 * POURQUOI — le rapprochement se calcule au serveur, le même que pour l'alerte du matin.
 */
import { useEffect, useState } from 'react'
import type { Flux } from '@/lib/reporting-flux'
import { supabase } from '@/lib/supabase'

interface State {
  key: string
  flux: Flux | null
  error: string | null
}

export function useFlux(entityId: string, month: string) {
  const key = `${entityId}:${month}`
  const [state, setState] = useState<State | null>(null)

  useEffect(() => {
    let cancelled = false
    async function run() {
      const response = await supabase.functions.invoke<Flux>('reporting-flux', {
        body: { entite: entityId, mois: month },
      })
      if (cancelled) return
      setState({
        key: `${entityId}:${month}`,
        flux: response.data,
        error:
          response.error || !response.data
            ? 'Les flux n’ont pas pu être lus. Recharge la page.'
            : null,
      })
    }
    void run()
    return () => {
      cancelled = true
    }
  }, [entityId, month])

  // Tant que la réponse est celle d'un autre mois, rien ne s'affiche.
  return state?.key === key ? state : { flux: null, error: null }
}
