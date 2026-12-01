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
  /** Le dernier envoi de ce mois à l'expert-comptable. */
  envoi: { a: string; le: string } | null
  sujet: string
  texte: string
  pieces: { nom: string; csv: string }[]
  intro: string | null
  conclusion: string | null
  note: string | null
  environnement: 'sandbox' | 'production'
}

/** Ce qu'on peut demander en plus de l'aperçu : enregistrer un texte (vide : l'effacer), ou envoyer. */
interface Change {
  intro?: string
  conclusion?: string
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

  const saveText = (change: Pick<Change, 'intro' | 'conclusion' | 'note'>) =>
    apply(change, 'Le texte n’a pas été enregistré. Réessaie.')

  /** Enregistre l'adresse de l'expert-comptable (la même que dans les Réglages), puis relit le récap. */
  const saveAccountant = async (email: string | null) => {
    const failure = 'L’adresse n’a pas été enregistrée. Réessaie.'
    // `select` : une mise à jour que la politique écarte ne lève rien, elle ne touche aucune ligne.
    const { data, error } = await supabase
      .from('reporting_entreprises')
      .update({ recap_comptable_email: email })
      .eq('entity_actor_id', entityId)
      .select('entity_actor_id')
    return error || data.length === 0 ? failure : apply({}, failure)
  }

  /** Envoie le récap à l'adresse confirmée. */
  const send = (to: string) =>
    apply(
      { envoyer: true, a: to },
      'L’e-mail n’est pas parti. Recharge la page et vérifie l’adresse.',
    )

  return { ...state, saveText, saveAccountant, send }
}
