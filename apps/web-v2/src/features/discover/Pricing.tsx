/**
 * QUOI     — le gratuit, l'Éclaireur et Conquérant côte à côte.
 * POURQUOI — maquette du 26/11/2026 : on doit voir d'un coup d'œil qu'il y a une partie gratuite.
 *            Conquérant ajouté le 11/12/2026, sombre comme sur /pro, pour pousser vers l'Éclaireur.
 * ATTENTION — prix et listes viennent de lib/pricing.ts et lib/pro-offer.ts, jamais écrits ici.
 */
import { Check } from 'lucide-react'
import { Link } from 'react-router-dom'
import { priceLines } from '@/lib/pricing'
import { COMING, CONQUERANT, FREE, PRO_ADDS } from '@/lib/pro-offer'

const TRIAL = '14 jours d’essai, annulable en un clic.'

interface PlanProps {
  tone: 'free' | 'pro' | 'conquerant'
  name: string
  tagline: string
  price: string
  unit: string
  note: string
  cta: { label: string; to: string }
  items: string[]
}

function Plan({ tone, name, tagline, price, unit, note, cta, items }: PlanProps) {
  return (
    <article className={`discover-plan discover-plan--${tone}`}>
      <header>
        <h3>{name}</h3>
        <p className="discover-plan__soft">{tagline}</p>
      </header>
      <div>
        <p className="discover-plan__price">
          <strong>{price}</strong>
          <span className="discover-plan__soft">{unit}</span>
        </p>
        <p className="discover-plan__soft">{note}</p>
      </div>
      <Link className="discover-button discover-plan__cta" to={cta.to}>
        {cta.label}
      </Link>
      <ul>
        {items.map((item) => (
          <li key={item}>
            <Check size={16} strokeWidth={2.4} aria-hidden />
            {item}
          </li>
        ))}
      </ul>
    </article>
  )
}

export function Pricing() {
  const pro = priceLines('eclaireur', 'TTC')
  const conquerant = priceLines('conquerant', 'TTC')

  return (
    <section id="tarif" className="discover-pricing">
      <h2 className="discover-title">Fellowship est gratuit. L’Éclaireur voit plus loin.</h2>
      <p className="discover-pricing__lead">
        Tu peux tenir ta saison sans jamais payer. Ou investir en toi.
      </p>
      <div className="discover-pricing__plans">
        <Plan
          tone="free"
          name="Gratuit"
          tagline="La base pour tenir ta saison"
          price="0 €"
          unit="pour toujours"
          note="Sans carte bancaire, sans limite de durée."
          cta={{ label: 'Commencer gratuitement', to: '/connexion' }}
          items={FREE}
        />
        <Plan
          tone="pro"
          name="Éclaireur"
          tagline="Pour ne plus rater les bons festivals"
          price={pro.big}
          unit={pro.unit}
          note={`${pro.note}. ${TRIAL}`}
          cta={{ label: 'Essayer l’Éclaireur 14 jours', to: '/pro' }}
          items={PRO_ADDS}
        />
        <Plan
          tone="conquerant"
          name="Conquérant"
          tagline="Pour ceux qui y croient à fond"
          price={conquerant.big}
          unit={conquerant.unit}
          note={`${conquerant.note}. Prix de lancement, garanti tant que tu restes abonné.`}
          cta={{ label: 'Devenir Conquérant', to: '/pro' }}
          items={[
            'Tout l’Éclaireur',
            ...CONQUERANT,
            ...COMING.map((item) => `Bientôt : ${item.charAt(0).toLowerCase()}${item.slice(1)}`),
          ]}
        />
      </div>
    </section>
  )
}
