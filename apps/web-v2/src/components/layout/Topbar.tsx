/**
 * QUOI     — la barre du haut : à gauche le retour et le repère déclarés par la page, à droite
 *            « Modifier la fiche » (si la page le déclare), la recherche partout (maquettes
 *            2584:842 et 2584:1056), Messages (maquette Story), la cloche, « Passer Pro » pour un compte
 *            gratuit (maquette 2540:233) et « Ajouter une date ».
 * POURQUOI — sortir d'un écran est du châssis, pas du contenu : la main cherche le retour au même
 *            coin sur tous les écrans.
 */
import { Wordmark } from '@/components/ui/Wordmark'
import { ArrowLeft, Pencil, Plus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { ProBadge } from '@/components/ui/ProBadge'
import { MessagesButton } from '@/features/discussions/MessagesButton'
import { StoryBar } from '@/features/discussions/StoryBar'
import { NotificationBell } from '@/features/notifications/NotificationBell'
import { useTransitionNavigate, useViewTransition } from '@/lib/navigation'
import { usePageChrome } from '@/lib/page-chrome'
import { usePlan } from '@/lib/usePlan'
import { useHome } from '@/lib/useHome'
import { TopbarSearch } from './TopbarSearch'

/**
 * Barre du haut : cloche + « Ajouter une date » à droite, et à gauche les
 * deux repères que la page déclare — par où l'on sort, puis où l'on est. Sur
 * la fiche d'un événement : la flèche de retour, puis le compte à rebours.
 * Les écrans qui ne déclarent rien laissent le coin vide.
 *
 * La sortie est ICI, dans le coin, et pas en tête du contenu : c'est du
 * châssis, pas du texte. La main la cherche au même endroit sur tous les
 * écrans, et la page peut s'ouvrir sur son titre.
 *
 * Le retour est celui du navigateur (.claude/rules/v2.md) : on revient à la page d'où l'on vient
 * — la Communauté, l'Explorer, le calendrier. Le chemin déclaré par la page ne sert que si la
 * fiche est la première page de l'onglet (lien reçu, nouvel onglet) : il n'y a alors pas
 * d'« avant » dans l'application. Uriel, 11/10/2026 : la fiche ramenait toujours au tableau de
 * bord.
 */
/** Au-delà, la page a défilé : la barre prend son fond givré. */
const SCROLLED_AFTER = 24

export function Topbar() {
  const [scrolled, setScrolled] = useState(false)
  const go = useTransitionNavigate()
  const { lead, back, edit } = usePageChrome()
  const navigate = useNavigate()
  const { pro } = usePlan()
  const { key, pathname } = useLocation()
  const { home } = useHome()
  const transition = useViewTransition()
  // « default » : la première entrée de l'onglet — aucune page de l'application avant elle.
  const firstPage = key === 'default'

  // En haut de page, la barre flotte sans fond ; son givre ne vient qu'au défilement (Uriel, 14/12).
  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > SCROLLED_AFTER)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
    }
  }, [])

  function leave(fallback: string) {
    if (firstPage) {
      go(fallback)
      return
    }
    transition('page', () => {
      void navigate(-1)
    })
  }

  return (
    <div className={scrolled ? 'topbar topbar--scrolled' : 'topbar'}>
      {/* Sur l'accueil, les sujets tiennent le coin gauche (Uriel, 20/12/2026). Ailleurs, sur
          téléphone, la barre latérale disparaît : la marque monte en haut à gauche, écrite comme
          sur la landing (Uriel, 19/10/2026), et ramène à l'accueil. */}
      {!back &&
        (pathname === home ? (
          <StoryBar />
        ) : (
          <Link to="/" className="topbar__home" aria-label="Fellowship, copilote">
            <Wordmark className="topbar__brand" />
          </Link>
        ))}
      {(back || lead) && (
        <div className="topbar__coin">
          {/* La MEME variante que la cloche, pas une imitation à côté. Le
              retour a d'abord été dessiné nu — « un chemin, pas une
              commande » — mais posé dans le châssis il est devenu le voisin
              direct de la cloche, et deux voisins identiques qui ne se
              ressemblent pas se remarquent. Uriel a tranché : les trois
              contrôles de la barre portent la même surface. */}
          {back && (
            <Button variant="icon" onClick={() => leave(back)} aria-label="Retour" title="Retour">
              <ArrowLeft size={20} strokeWidth={1.75} />
            </Button>
          )}
          {lead && <p className="topbar__lead">{lead}</p>}
        </div>
      )}
      {/* Les commandes, en un bloc : sur ordinateur, c'est lui seul qui prend le fond au défilement. */}
      <div className="topbar__actions">
        {edit && (
          <Button
            className="topbar__edit"
            icon={<Pencil size={18} strokeWidth={1.75} />}
            onClick={() => go(edit)}
            aria-label="Modifier la fiche"
          >
            <span className="topbar__add-label">Modifier la fiche</span>
          </Button>
        )}
        <TopbarSearch />
        <MessagesButton />
        <NotificationBell />
        {!pro && pathname !== '/pro' && (
          <Button variant="pro" className="topbar__pro" onClick={() => go('/pro')}>
            Passer
            <ProBadge />
          </Button>
        )}
        <Button
          variant="action"
          className="topbar__add"
          icon={<Plus size={20} strokeWidth={2} />}
          onClick={() => go('/evenements/nouveau')}
          aria-label="Ajouter une date"
        >
          <span className="topbar__add-label">Ajouter une date</span>
        </Button>
      </div>
    </div>
  )
}
