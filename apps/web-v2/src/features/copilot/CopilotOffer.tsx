/**
 * QUOI     — sans Conquérant, sous « Adopte Lowe, ton copilote » : pourquoi l'adopter, en cinq
 *            lignes, et « Voir les formules ».
 * POURQUOI — Uriel, 21/12/2026 : une page qui donne envie, sans cadre, une liste avec de belles
 *            icônes et un bouton épuré.
 */
import { AlarmClock, Sunrise, Tent, Users, Wallet, type LucideIcon } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useTransitionNavigate } from '@/lib/navigation'

const REASONS: { Icon: LucideIcon; tone: string; title: string; text: string }[] = [
  {
    Icon: Sunrise,
    tone: 'ocre',
    title: 'Une seule chose à faire, chaque matin',
    text: 'Lowe trie tes opportunités et te tend la plus urgente.',
  },
  {
    Icon: AlarmClock,
    tone: 'brique',
    title: 'Les dossiers avant qu’ils ferment',
    text: 'Il te rappelle chaque candidature à temps.',
  },
  {
    Icon: Wallet,
    tone: 'sauge',
    title: 'Tes acomptes à jour',
    text: 'Ce qui reste à payer, au moment de le régler.',
  },
  {
    Icon: Tent,
    tone: 'terre',
    title: 'Des festivals faits pour toi',
    text: 'Il repère ceux qui ressemblent à tes dates.',
  },
  {
    Icon: Users,
    tone: 'bleu',
    title: 'Tes amis sur la route',
    text: 'Il te dit qui va au même festival et te propose des connexions.',
  },
]

export function CopilotOffer() {
  const go = useTransitionNavigate()
  return (
    <section className="copilot-offer" aria-label="Pourquoi adopter Lowe">
      <ul className="copilot-offer__list">
        {REASONS.map(({ Icon, tone, title, text }) => (
          <li key={title} className={`copilot-offer__reason copilot-offer__reason--${tone}`}>
            <span className="copilot-offer__icon">
              <Icon size={20} strokeWidth={1.75} aria-hidden="true" />
            </span>
            <span>
              <b className="copilot-offer__title">{title}</b>
              <span className="copilot-offer__text">{text}</span>
            </span>
          </li>
        ))}
      </ul>
      <Button onClick={() => go('/pro')}>Voir les formules</Button>
    </section>
  )
}
