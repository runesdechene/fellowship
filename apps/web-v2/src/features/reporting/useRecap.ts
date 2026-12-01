/**
 * QUOI     — charge l'aperçu du récap d'un mois : destinataire, objet, texte, pièces jointes et dernier
 *            envoi, par la fonction `reporting-recap` ; l'envoie à la demande.
 * POURQUOI — l'aperçu est fabriqué par le même code que l'e-mail : ce qu'on lit ici est ce qui part.
 *            Rien n'est recalculé dans l'écran.
 */
import { useCallback, useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'

export interface Recap {
  destinataire: string | null
  versLeComptable: boolean
  dernierEnvoi: { mois: string; a: string; le: string } | null
  sujet: string
  texte: string
  pieces: { nom: string; csv: string }[]
  intro: string | null
  note: string | null
  environnement: 'sandbox' | 'production'
}

/** Ce qu'on peut demander en plus de l'aperçu : enregistrer un texte (vide : l'effacer), ou envoyer. */
interface Change {
  intro?: string
  note?: string
  envoyer?: boolean
  a?: string
}

async function loadRecap(entityId: string, month: string, change: Change = {}): Promise<Recap> {
  const response = await supabase.functions.invoke<Recap>('reporting-recap', {
    body: { entite: entityId, mois: month, ...change },
  })
  if (response.error || !response.data) throw new Error('Le récap n’a pas pu être préparé.')
  return response.data
}

export function useRecap(entityId: string, month: string) {
  const [state, setState] = useState<{ recap: Recap | null; error: string | null }>({
    recap: null,
    error: null,
  })

  useEffect(() => {
    let cancelled = false
    async function run() {
      try {
        const recap = await loadRecap(entityId, month)
        if (cancelled) return
        setState({ recap, error: null })
      } catch (error) {
        if (cancelled) return
        setState({
          recap: null,
          error: error instanceof Error ? error.message : 'Chargement impossible',
        })
      }
    }
    void run()
    return () => {
      cancelled = true
    }
  }, [entityId, month])

  /** Applique un changement et reprend le récap qui en tient compte. Rend `failure` s'il échoue. */
  const apply = useCallback(
    async (change: Change, failure: string) => {
      try {
        setState({ recap: await loadRecap(entityId, month, change), error: null })
        return null
      } catch {
        return failure
      }
    },
    [entityId, month],
  )

  const saveText = (change: Pick<Change, 'intro' | 'note'>) =>
    apply(change, 'Le texte n’a pas été enregistré. Réessaie.')

  /** Envoie le récap à l'adresse confirmée. */
  const send = (to: string) =>
    apply(
      { envoyer: true, a: to },
      'L’e-mail n’est pas parti. Recharge la page et vérifie l’adresse.',
    )

  return { ...state, saveText, send }
}
