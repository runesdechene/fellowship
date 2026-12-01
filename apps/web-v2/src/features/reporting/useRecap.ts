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
  note: string | null
  environnement: 'sandbox' | 'production'
}

/** Prépare le récap ; avec une note, l'enregistre d'abord (vide : l'efface) ; avec `to`, l'envoie. */
async function loadRecap(
  entityId: string,
  month: string,
  note?: string,
  to?: string,
): Promise<Recap> {
  const response = await supabase.functions.invoke<Recap>('reporting-recap', {
    body: { entite: entityId, mois: month, note, envoyer: to !== undefined, a: to },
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

  /** Enregistre la précision du mois et rend le récap qui en tient compte. Rend le message d'échec, ou null. */
  const saveNote = useCallback(
    async (note: string) => {
      try {
        setState({ recap: await loadRecap(entityId, month, note), error: null })
        return null
      } catch {
        return 'La précision n’a pas été enregistrée. Réessaie.'
      }
    },
    [entityId, month],
  )

  /** Envoie le récap à l'adresse confirmée. Rend le message d'échec, ou null. */
  const send = useCallback(
    async (to: string) => {
      try {
        setState({ recap: await loadRecap(entityId, month, undefined, to), error: null })
        return null
      } catch {
        return 'L’e-mail n’est pas parti. Recharge la page et vérifie l’adresse.'
      }
    },
    [entityId, month],
  )

  return { ...state, saveNote, send }
}
