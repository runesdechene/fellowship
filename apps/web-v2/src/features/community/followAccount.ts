/**
 * QUOI     — l'écriture d'un abonnement, annoncé ou non comme une bienvenue.
 * POURQUOI — Ma communauté et les moments du tableau de bord font le même geste : une seule écriture.
 */
import { supabase } from '@/lib/supabase'
import { NETWORK_CHANGED } from './useNetwork'

/** `welcome` : la base l'annonce au nouveau venu comme une bienvenue. Rend vrai si c'est pris. */
export async function followAccount(
  actorId: string,
  id: string,
  welcome: boolean,
): Promise<boolean> {
  const { error } = await supabase
    .from('follows')
    .insert({ follower_actor: actorId, following_actor: id, welcome })
  if (error) return false
  window.dispatchEvent(new Event(NETWORK_CHANGED))
  return true
}
