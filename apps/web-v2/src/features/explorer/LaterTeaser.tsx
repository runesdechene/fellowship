/**
 * QUOI     — en gratuit, au pied de l'accueil : les affiches floutées des mois que l'horizon cache,
 *            « 12 festivals t'attendent de juin à novembre », et le bouton vers l'Éclaireur.
 * POURQUOI — maquette Explorer validée le 14/12/2026 : montrer ce que l'Éclaireur ouvre, avec le
 *            vrai nombre, plutôt qu'une phrase.
 * ATTENTION — les affiches floutées sont décoratives (aria-hidden) ; le flou se paie sur la taille
 *            affichée (interface.md), d'où six petites affiches au plus.
 */
import { Lock } from 'lucide-react'
import { Poster } from '@/components/ui/Poster'
import { Button } from '@/components/ui/Button'
import { formatDateRange } from '@/lib/dates'
import { FREE_MONTHS, laterRange } from '@/lib/explorer'
import type { SearchEvent } from '@/lib/event-search'
import { useTransitionNavigate } from '@/lib/navigation'

export function LaterTeaser({ count, events }: { count: number; events: SearchEvent[] }) {
  const go = useTransitionNavigate()
  if (count === 0) return null
  const range = laterRange(new Date(), FREE_MONTHS)
  return (
    <section className="later">
      <div className="later__ghosts" aria-hidden>
        {events.map((event) => (
          <Poster
            key={event.id}
            className="later__ghost"
            imageUrl={event.imageUrl}
            tags={event.tags}
            cover={{
              name: event.name,
              city: event.city,
              dates: formatDateRange(event.startDate, event.endDate),
            }}
          />
        ))}
      </div>
      <div className="later__text">
        <span className="later__range">{range.charAt(0).toUpperCase() + range.slice(1)}</span>
        <h2 className="later__title">
          {count} {count > 1 ? 'festivals t’attendent' : 'festival t’attend'} de{' '}
          <mark className="later__mark">{range}</mark>.
        </h2>
        <p className="later__note">
          Avec le mode Éclaireur, tu vois toute l’année : de quoi caler ta saison avant que les
          dossiers ferment.
        </p>
        <Button variant="pro" onClick={() => go('/pro')}>
          <Lock size={16} strokeWidth={2.2} />
          Voir toute l’année avec le mode Éclaireur
        </Button>
      </div>
    </section>
  )
}
