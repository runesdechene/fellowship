/**
 * QUOI     — /pro, la page de l'offre : l'accroche, le choix HT / TTC, les cartes Gratuit,
 *            Éclaireur et Conquérant, le parrainage, la FAQ ; et le bandeau du retour de Stripe.
 * POURQUOI — toutes les invitations du gratuit mènent ici (maquette « Offre Pro »). Le Pro est
 *            annuel seulement (11/12/2026). Le choix HT / TTC vit dans l'adresse (`?prix=ttc`).
 * ATTENTION — sur téléphone, la carte Pro passe en premier (ordre CSS).
 */
import { useSearchParams } from 'react-router-dom'
import { ProBadge } from '@/components/ui/ProBadge'
import { useAuth } from '@/lib/auth'
import { formatFullDate } from '@/lib/dates'
import { useDeclarePageChrome } from '@/lib/page-chrome'
import { billingAction } from '@/lib/plan'
import { taxFrom, type Tax } from '@/lib/pricing'
import { usePlan } from '@/lib/usePlan'
import { FreeCard, PaidCard } from './PlanCard'
import { ProFaq } from './ProFaq'
import { ReferralCard } from './ReferralCard'
import { useCheckoutReturn, type ReturnState } from './useCheckoutReturn'

/** L'essai dure 14 jours, 30 pour un filleul : la date vient de Stripe, jamais d'un nombre écrit ici.
 *  Elle ne se lit qu'une fois le Pro arrivé : avant, `trial_end` peut être celui d'un ancien essai. */
function bannerText(state: Exclude<ReturnState, 'none'>, trialEnd: string | null): string {
  if (state === 'late')
    return 'Ton paiement est enregistré ; ton compte passe en Éclaireur dans quelques instants. Recharge la page si rien ne change.'
  // Sans essai (un seul par enseigne), `trial_end` est vide ou passé : rien à annoncer.
  return state === 'welcome' && trialEnd && new Date(trialEnd) > new Date()
    ? `Bienvenue parmi les Éclaireurs. Ton essai court jusqu’au ${formatFullDate(new Date(trialEnd))}.`
    : 'Bienvenue parmi les Éclaireurs.'
}

function TaxSwitch({ value, onChange }: { value: Tax; onChange: (next: Tax) => void }) {
  return (
    <div className="tax-switch" role="group" aria-label="Afficher les prix">
      {(['HT', 'TTC'] as const).map((tax) => (
        <button
          key={tax}
          type="button"
          className={
            tax === value ? 'tax-switch__option tax-switch__option--on' : 'tax-switch__option'
          }
          aria-pressed={tax === value}
          onClick={() => {
            onChange(tax)
          }}
        >
          {tax === 'HT' ? 'Hors taxes' : 'TTC'}
        </button>
      ))}
    </div>
  )
}

export function ProPage() {
  useDeclarePageChrome({ poster: null, lead: null, back: '/' })
  const { actor, entities } = useAuth()
  const { pro, conquerant } = usePlan()
  const [params, setParams] = useSearchParams()
  const tax = taxFrom(params.get('prix'))
  const back = useCheckoutReturn()
  const entity =
    actor?.kind === 'entity' ? (entities.find((row) => row.actor_id === actor.id) ?? null) : null
  const compedUntil =
    entity?.comped_pro_until && new Date(entity.comped_pro_until) > new Date()
      ? entity.comped_pro_until
      : null

  return (
    <div className="pro-page">
      {back !== 'none' && (
        <p className="pro-page__banner" role="status">
          {bannerText(back, entity?.trial_end ?? null)}
        </p>
      )}
      <header className="pro-page__head">
        <ProBadge />
        <h1 className="pro-page__title">Découvre toute ton année.</h1>
        <p className="pro-page__text">
          Les exposants qui anticipent ne ratent ni une clôture de candidature, ni une nouvelle
          édition.
        </p>
        <TaxSwitch
          value={tax}
          onChange={(next) => {
            // L'autre paramètre (le retour de Stripe) reste : on ne coupe pas sa relecture.
            setParams((current) => {
              const params = new URLSearchParams(current)
              if (next === 'TTC') params.set('prix', 'ttc')
              else params.delete('prix')
              return params
            })
          }}
        />
      </header>
      <div className="pro-page__plans">
        <FreeCard current={!pro} />
        {(['eclaireur', 'conquerant'] as const).map((formule) => (
          <PaidCard
            key={formule}
            formule={formule}
            tax={tax}
            current={pro && (formule === 'conquerant') === conquerant}
            pro={pro}
            entityId={entity?.actor_id ?? null}
            action={billingAction(entity)}
            compedUntil={compedUntil}
            settling={back === 'waiting' || back === 'late'}
            trialUsed={Boolean(entity?.stripe_subscription_id)}
          />
        ))}
      </div>
      {entity && <ReferralCard entityId={entity.actor_id} brandName={entity.brand_name} />}
      <ProFaq />
    </div>
  )
}
