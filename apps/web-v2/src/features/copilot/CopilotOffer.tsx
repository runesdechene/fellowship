/**
 * QUOI     — sans Conquérant, à la place de la pile : ce que Lowe fait pour un exposant, et le
 *            bouton vers Conquérant.
 * POURQUOI — Uriel, 21/12/2026 : les notes floutées ne donnaient pas envie ; on dit plutôt ce que
 *            le copilote offre, sous Lowe qui annonce combien de choses il a déjà pour le compte.
 */
import { Check, Lock } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useTransitionNavigate } from '@/lib/navigation'

const OFFERS = [
  'Chaque matin, la seule chose à faire avant qu’il soit trop tard',
  'Les dossiers qui ferment et les acomptes à régler',
  'Les festivals qui ressemblent aux tiens, dès qu’ils arrivent',
  'Les amis qui vont au même festival que toi',
  'Lowe retient tes goûts et trie ses idées pour toi',
]

export function CopilotOffer() {
  const go = useTransitionNavigate()
  return (
    <section className="copilot-offer" aria-label="Ce que fait Lowe">
      <ul className="copilot-offer__list">
        {OFFERS.map((offer) => (
          <li key={offer}>
            <Check size={16} strokeWidth={2} aria-hidden="true" />
            {offer}
          </li>
        ))}
      </ul>
      <Button variant="pro" onClick={() => go('/pro')}>
        <Lock size={16} strokeWidth={2} aria-hidden="true" />
        Les voir avec Conquérant
      </Button>
    </section>
  )
}
