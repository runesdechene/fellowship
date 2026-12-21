/**
 * QUOI     — les trois cartes de l'offre : Gratuit (et ce qu'il ne fait pas), Éclaireur et
 *            Conquérant, leur prix, leur bouton, leurs avantages.
 * POURQUOI — maquette Claude Design « l'offre à trois formules », variante B (Uriel, 11/12/2026) :
 *            Éclaireur porte le liseré terre ; Conquérant, en carte sombre, au prix de lancement,
 *            pousse vers Éclaireur par contraste et dit ce qui vient sans promettre de date. Lowe,
 *            le copilote, y a son encadré (21/12/2026).
 * ATTENTION — le prix vient de lib/pricing.ts (celui que Stripe facture). Le bouton ne se reclique
 *            pas pendant l'ouverture du paiement : un seul appel part. Sans SIREN, le serveur
 *            refuse le paiement : la fenêtre de facturation s'ouvre, puis le paiement repart.
 */
import { ArrowRight, Check, Heart, Minus } from 'lucide-react'
import { useState } from 'react'
import { formatFullDate } from '@/lib/dates'
import { priceLines, type Formule, type Tax } from '@/lib/pricing'
import { CONQUERANT, COMING } from '@/lib/pro-offer'
import { openPortal, startCheckout } from '@/lib/stripe'
import { RobotAwake } from '../copilot/CopilotRobot'
import { BillingDialog } from '../settings/BillingDialog'

const FREE = [
  'Festivals sur tes 6 prochains mois',
  'Ton calendrier, aussi loin que tu veux',
  'Tes amis, l’activité du réseau et la communauté',
  'La note globale, les avis et les questions sur chaque festival',
  'Ta vitrine, et son intégration sur ton site avec la mention Fellowship',
]

const FREE_LIMITS = [
  'Rien au-delà de 6 mois dans Festivals',
  'Aucun rappel avant une clôture de candidature',
  'Aucune alerte quand un festival annonce sa nouvelle édition',
  'Notes détaillées et bilans masqués',
]

const ECLAIREUR = [
  'Festivals sur toute l’année',
  'Tous les nouveaux festivals, même lointains, par notification et e-mail',
  'Un rappel avant chaque clôture de candidature',
  'Prévenu dès qu’un festival que tu as fait annonce sa nouvelle édition',
  'Des festivals faits pour toi, trouvés par Fellowship',
  'Les notes détaillées : affluence, organisation, rentabilité',
  'Le badge Certifié et l’intégration à tes couleurs',
]

function Advantages({ items }: { items: string[] }) {
  return (
    <ul className="plan-card__list">
      {items.map((item) => (
        <li key={item}>
          <Check size={15} strokeWidth={2} />
          {item}
        </li>
      ))}
    </ul>
  )
}

export function FreeCard({ current }: { current: boolean }) {
  return (
    <article className="plan-card">
      <div className="plan-card__head">
        <span className="plan-card__name">Gratuit</span>
        <span className="plan-card__price">
          <span className="plan-card__big">0 €</span>
          <span className="plan-card__unit">pour toujours</span>
        </span>
        <span className="plan-card__note">Sans carte bancaire</span>
      </div>
      {current && <span className="plan-card__current">Ton offre actuelle</span>}
      <hr className="plan-card__rule" />
      <Advantages items={FREE} />
      <span className="plan-card__group">Ce que le gratuit ne fait pas :</span>
      <ul className="plan-card__list plan-card__list--limits">
        {FREE_LIMITS.map((item) => (
          <li key={item}>
            <Minus size={15} strokeWidth={2} />
            {item}
          </li>
        ))}
      </ul>
    </article>
  )
}

interface PaidCardProps {
  formule: Formule
  tax: Tax
  /** L'enseigne active est sur cette formule (payée, ou offerte pour Éclaireur). */
  current: boolean
  /** L'enseigne active est déjà payante, quelle que soit la formule. */
  pro: boolean
  /** null : compte personnel, l'offre vit sur une enseigne. */
  entityId: string | null
  /** S'abonner, gérer son abonnement Stripe, ou rien (lib/plan.ts, billingAction). */
  action: 'checkout' | 'portal' | 'none'
  /** Un Éclaireur offert, sans abonnement : jusqu'à quand il court. */
  compedUntil: string | null
  /** Juste après un paiement, le temps que Stripe prévienne la base : on ne propose rien. */
  settling: boolean
  /** L'enseigne a déjà eu un abonnement : un seul essai par enseigne (Uriel, 19/10/2026). */
  trialUsed: boolean
}

function ctaLabel({ formule, action, pro, trialUsed }: PaidCardProps): string {
  if (action === 'portal') return 'Gérer mon abonnement'
  if (formule === 'conquerant') return 'Devenir Conquérant'
  return pro || trialUsed ? 'M’abonner' : 'Essayer 14 jours gratuitement'
}

export function PaidCard(props: PaidCardProps) {
  const { formule, tax, current, entityId, action, compedUntil, settling } = props
  const [opening, setOpening] = useState(false)
  const [failed, setFailed] = useState(false)
  const [askBilling, setAskBilling] = useState(false)
  const { big, unit, note } = priceLines(formule, tax)
  const conquerant = formule === 'conquerant'
  const hintId = `plan-card-hint-${formule}`

  async function launch(id: string) {
    setOpening(true)
    setFailed(false)
    try {
      if (action === 'portal') {
        await openPortal(id)
      } else if ((await startCheckout(id, formule)) === 'missing-billing') {
        setOpening(false)
        setAskBilling(true)
      }
      // Sinon le navigateur part vers Stripe : le bouton reste inactif.
    } catch {
      setOpening(false)
      setFailed(true)
    }
  }

  function open() {
    if (!entityId || opening || settling || action === 'none') return
    void launch(entityId)
  }

  return (
    <article
      className={conquerant ? 'plan-card plan-card--conquerant' : 'plan-card plan-card--pro'}
    >
      <div className="plan-card__head">
        <span className="plan-card__name">{conquerant ? 'Conquérant' : 'Éclaireur'}</span>
        <span className="plan-card__price">
          <span className="plan-card__big">{big}</span>
          <span className="plan-card__unit">{unit}</span>
        </span>
        <span className="plan-card__note">{note}</span>
        {conquerant && (
          <span className="plan-card__launch">
            Prix de lancement, garanti tant que tu restes abonné
          </span>
        )}
      </div>
      {current && <span className="plan-card__current">Ton offre actuelle</span>}
      <button
        type="button"
        className="plan-card__cta"
        disabled={action === 'none' || opening || settling}
        aria-describedby={action === 'none' ? hintId : undefined}
        onClick={open}
      >
        {opening ? 'Ouverture…' : ctaLabel(props)}
        {!opening && <ArrowRight size={15} strokeWidth={2} />}
      </button>
      {!conquerant && compedUntil && action === 'checkout' && (
        <p className="plan-card__hint">
          Ton Éclaireur offert court jusqu’au {formatFullDate(new Date(compedUntil))}.
        </p>
      )}
      {action === 'none' && (
        <p className="plan-card__hint" id={hintId}>
          Les formules vivent sur une enseigne : passe sur ton compte exposant.
        </p>
      )}
      {failed && (
        <p className="plan-card__hint" role="status">
          Le paiement n’a pas pu s’ouvrir. Réessaie dans un instant.
        </p>
      )}
      {askBilling && entityId && (
        <BillingDialog
          entityId={entityId}
          initial={{ legalName: '', siren: '', abroad: false }}
          onClose={() => {
            setAskBilling(false)
          }}
          onSaved={() => {
            void launch(entityId)
          }}
        />
      )}
      <hr className="plan-card__rule" />
      {conquerant ? (
        <>
          {/* Le copilote est à Conquérant seul (Uriel, 21/12/2026) : il passe en tête. */}
          <div className="plan-card__lowe">
            <RobotAwake cheers={0} />
            <b>Lowe, ton copilote</b>
            <p>Chaque matin, il trie tes opportunités et te tend la plus urgente.</p>
          </div>
          <span className="plan-card__group">Tout l’Éclaireur, et :</span>
          <Advantages items={CONQUERANT} />
          <span className="plan-card__group">Les grosses nouveautés, dès leur sortie :</span>
          <ul className="plan-card__coming">
            {COMING.map((item) => (
              <li key={item}>
                <span className="plan-card__soon">À venir</span>
                {item}
              </li>
            ))}
          </ul>
          <p className="plan-card__hint">
            Les nouveautés arrivent au fil des mises à jour, sans date annoncée. Tu en profites dès
            leur sortie, sans rien payer de plus.
          </p>
          <p className="plan-card__support">
            <Heart size={16} strokeWidth={2} />
            Et tu soutiens Fellowship : ton abonnement finance les prochaines nouveautés. Pour ceux
            qui y croient à fond.
          </p>
        </>
      ) : (
        <>
          <span className="plan-card__group">Tout le gratuit, et :</span>
          <Advantages items={ECLAIREUR} />
        </>
      )}
    </article>
  )
}
