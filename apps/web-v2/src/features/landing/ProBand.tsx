/**
 * QUOI     — la bande Pro, sur la terre : le grand paragraphe, « Gratuit » et le prix du Pro côte
 *            à côte, chacun avec ses avantages, deux appels, et l'écran « Pour toi ».
 * POURQUOI — maquette 2290:2 (bande 2302:2, texte 2290:1322) ; le gratuit se lit d'abord, pour que
 *            personne ne croie l'application payante (Uriel, 14/10/2026).
 * ATTENTION — le prix vient de lib/pricing.ts : toujours celui que Stripe facture.
 */
import { ArrowRight, Check } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Showcase } from '@/lib/landing'
import { priceLines } from '@/lib/pricing'
import { FREE, PRO_ADDS } from '@/lib/pro-offer'
import { LandingBand } from './LandingBand'
import { ForYouScreen } from './screens/ForYouScreen'

function Advantages({ items }: { items: string[] }) {
  return (
    <ul className="landing-pro__adds">
      {items.map((item) => (
        <li key={item}>
          <Check size={15} strokeWidth={2.4} aria-hidden />
          {item}
        </li>
      ))}
    </ul>
  )
}

export function ProBand({ showcase }: { showcase: Showcase | null }) {
  const pro = priceLines('eclaireur', 'TTC')
  return (
    <LandingBand
      tone="earth"
      slant="fall"
      id="pro"
      posters={showcase?.wall}
      className="landing-pro"
    >
      <div className="landing-pro__main">
        <div className="landing-pro__text">
          <p className="landing-statement">
            <strong>Ne rate plus les bons festivals.</strong> L’Éclaireur te dit lesquels
            rapportent, te prévient avant chaque clôture et tient le bilan de ta saison.
          </p>
          <div className="landing-pro__offers">
            <div>
              <p className="landing-pro__big">Gratuit</p>
              <p className="landing-pro__label">La base pour tenir ta saison</p>
              <p className="landing-pro__note">Sans carte bancaire, sans limite de durée.</p>
              <Advantages items={FREE} />
            </div>
            <div>
              <p className="landing-pro__big">{pro.big}</p>
              <p className="landing-pro__label">L’Éclaireur, TTC par mois</p>
              <p className="landing-pro__note">
                {pro.note}. 14 jours d’essai, annulable en un clic.
              </p>
              <Advantages items={PRO_ADDS} />
            </div>
          </div>
          <div className="landing-pro__ctas">
            <Link
              className="landing-button landing-button--pill landing-button--cream"
              to="/connexion"
            >
              Commencer gratuitement
              <ArrowRight size={17} strokeWidth={2} aria-hidden />
            </Link>
            <Link className="landing-pro__more" to="/pro">
              Essayer l’Éclaireur 14 jours
              <ArrowRight size={17} strokeWidth={2} aria-hidden />
            </Link>
          </div>
        </div>
        {showcase && showcase.dossiers.length > 0 && <ForYouScreen showcase={showcase} />}
      </div>
    </LandingBand>
  )
}
