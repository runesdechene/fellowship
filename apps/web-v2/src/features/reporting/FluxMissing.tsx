/**
 * QUOI     — « Pas encore pris en compte » : la liste, toujours sous les yeux, de ce que le reporting
 *            ne compte pas ou ne sait pas encore faire.
 * POURQUOI — qu'aucun oubli connu ne passe pour couvert (Uriel, 01/12/2026).
 * ATTENTION — écrite à la main : une ligne ne part que quand le code la traite, dans le même commit.
 */
import { HomeCard } from '@/features/admin-home/HomeCard'
import { DayMark } from './DayMark'

const MISSING: [string, string][] = [
  [
    'Stripe',
    'Aucune vente Stripe n’est lue. Les abonnements Fellowship aux pros français passent par Pennylane. À brancher avant la première vente à un particulier.',
  ],
  [
    'Abonnement Fellowship à un pro étranger',
    'Qui le déclare reste à confirmer avec le comptable.',
  ],
  [
    'PDF et formations en ligne',
    'L’outil suppose des biens à 20 %. Leur taux et leur catégorie sont à voir avant la première vente.',
  ],
  [
    'Cartes cadeaux',
    'Une carte se déclare quand elle sert. Son achat encaissé sera signalé à tort comme un encaissement sans vente.',
  ],
  [
    'Facture pro demandée après la déclaration',
    'Le cadre B7 est à vérifier avec le comptable et dans Pennylane.',
  ],
  [
    'Journée refusée par SuperPDP',
    'Aucun bouton ne permet encore de la corriger et de la renvoyer.',
  ],
  [
    'Remboursement SumUp dans un versement',
    'Jamais rencontré : sa lecture est à vérifier au premier.',
  ],
  [
    'Stand hors de France',
    'Seules la Suisse et la Belgique sont reconnues. Ailleurs, la vente est comptée en France.',
  ],
  ['Seuil de 10 000 € dans l’Union européenne', 'Seules les ventes Shopify y sont comptées.'],
  ['Envoi réel à l’administration', 'Verrouillé : seul le bac à sable est possible.'],
]

export function FluxMissing() {
  return (
    <HomeCard title="Pas encore pris en compte" hint="À faire">
      <ul className="reporting-todo">
        {MISSING.map(([title, note]) => (
          <li key={title} className="reporting-todo__row">
            <DayMark mark="venir" size="l" />
            <span className="reporting-todo__text">
              <strong>{title}</strong>
              <span>{note}</span>
            </span>
          </li>
        ))}
      </ul>
    </HomeCard>
  )
}
