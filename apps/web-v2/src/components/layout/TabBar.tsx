/**
 * QUOI     — la barre d'onglets du téléphone : Copilote, Calendrier, Explorer (la loupe, au centre),
 *            Communauté, et
 *            « Moi » à droite, qui ouvre le menu du compte en feuille : elle monte du bas, sur un
 *            voile, et se ferme d'un geste vers le bas (comme la V1, Uriel, 19/10/2026). Son contenu
 *            suit la maquette 2123:66 ; l'administration et le thème s'y ajoutent, comme sur ordinateur.
 * POURQUOI — sur un écran étroit la barre latérale disparaît ; la navigation passe au pouce, en bas
 *            (maquette 2027 mobile). L'onglet actif porte le dégradé du logo.
 *            Un point rouge sur Explorer : des festivals à découvrir ; sur Communauté : l'actu des
 *            amis ou des demandes d'ami (Uriel, 10/11/2026). Un
 *            autre sur « Moi » : une nouveauté attend, et le menu mène aux Nouveautés (maquette 2371:443).
 * ATTENTION — invisible sur ordinateur (tab-bar.css). Elle glisse hors de l'écran quand une
 *            discussion est ouverte : le champ de saisie prend le bas de l'écran, comme sur WhatsApp.
 */
import {
  Bell,
  CalendarDays,
  ChartColumn,
  Check,
  CircleGauge,
  LogOut,
  Plus,
  Tent,
  Settings,
  Shield,
  Store,
  Users,
  Lock,
} from 'lucide-react'
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { NavLink, useMatch } from 'react-router-dom'
import { Avatar } from '@/components/ui/Avatar'
import { LegalLink } from '@/components/ui/LegalLink'
import { ProBadge } from '@/components/ui/ProBadge'
import { ThemeSwitch } from '@/components/ui/ThemeSwitch'
import { ADMIN_HOME } from '@/lib/admin-mode'
import { useAuth } from '@/lib/auth'
import { useTransitionNavigate } from '@/lib/navigation'
import type { NavBadge } from '@/lib/network'
import { usePlan } from '@/lib/usePlan'
import { useHome } from '@/lib/useHome'
import { InstallMenuItem } from './InstallMenuItem'

// Explorer à la loupe, pile au centre, comme Instagram ; « + » reste en haut (maquette 2779:470,
// Uriel, 05/11/2026).
const TABS: ReadonlyArray<{ to: string; label: string; Icon: typeof Tent }> = [
  { to: '/', label: 'Copilote', Icon: CircleGauge },
  { to: '/calendrier', label: 'Calendrier', Icon: CalendarDays },
  { to: '/festivals', label: 'Festivals', Icon: Tent },
  { to: '/communaute', label: 'Communauté', Icon: Users },
]

// Au-delà de cette descente, la feuille lâchée se ferme ; en deçà, elle remonte.
const SWIPE_TO_CLOSE = 80

export function TabBar({
  community,
  explore,
  updatesUnread,
}: {
  community: NavBadge | null
  explore: NavBadge | null
  updatesUnread: boolean
}) {
  const conversation = useMatch('/messages/:id')
  const chatting = !!conversation && conversation.params.id !== 'nouveau'
  const { pro } = usePlan()
  const { copilot } = useHome()
  const { actor, actors, entities, person, switchActor, signOut } = useAuth()
  const go = useTransitionNavigate()
  // Les mêmes accès que la barre latérale : sa vitrine, et l'administration pour un admin.
  const vitrine = entities.find((entity) => entity.actor_id === actor?.id)?.public_slug
  const [open, setOpen] = useState(false)
  const sheet = useRef<HTMLDialogElement>(null)
  // Le doigt qui tire la feuille vers le bas : d'où il est parti, et de combien il l'a descendue.
  const pullStart = useRef<number | null>(null)
  const [pull, setPull] = useState(0)

  useEffect(() => {
    if (open) sheet.current?.showModal()
    else sheet.current?.close()
  }, [open])

  function close() {
    setOpen(false)
  }

  function release(event: PointerEvent) {
    // La descente se lit sur le lâcher lui-même : `pull` peut retarder d'un rendu.
    const descent = pullStart.current === null ? 0 : event.clientY - pullStart.current
    // Fermée sur-le-champ : remise en place d'abord, elle repasserait sous le doigt.
    if (descent > SWIPE_TO_CLOSE) sheet.current?.close()
    pullStart.current = null
    setPull(0)
  }

  return (
    <>
      {/* <dialog> fait le voile, Échap et le piège du focus ; un toucher sur le voile ferme.
          Le contenu vit dans un bloc à part : le clic qui suit un glisser part vers l'ancêtre
          commun, et ne doit pas tomber sur le <dialog> comme un toucher sur le voile. */}
      <dialog
        ref={sheet}
        className="tab-sheet"
        aria-label="Mes comptes"
        onClose={close}
        onClick={(event) => {
          if (event.target === event.currentTarget) close()
        }}
      >
        <div
          className={pull > 0 ? 'tab-sheet__body tab-sheet__body--pulled' : 'tab-sheet__body'}
          style={{ '--sheet-pull': `${pull}px` } as CSSProperties}
          onPointerDown={(event) => {
            pullStart.current = event.clientY
          }}
          onPointerMove={(event) => {
            if (pullStart.current !== null) setPull(Math.max(0, event.clientY - pullStart.current))
          }}
          onPointerUp={release}
          onPointerCancel={release}
        >
          <span className="tab-sheet__grab" aria-hidden="true" />
          <p className="tab-sheet__label">Tes comptes</p>
          {actors.map((item) => (
            <button
              key={item.id}
              type="button"
              className={
                item.id === actor?.id
                  ? 'tab-sheet__item tab-sheet__item--current'
                  : 'tab-sheet__item'
              }
              onClick={() => {
                switchActor(item.id)
                close()
              }}
            >
              <Avatar className="tab-sheet__avatar" src={item.avatarUrl} name={item.label} />
              <span className="tab-sheet__identity">
                <b>{item.label}</b>
                <span>{item.roleLabel}</span>
              </span>
              {item.id === actor?.id && <Check size={16} strokeWidth={2} />}
            </button>
          ))}
          {vitrine && (
            <NavLink to={`/${vitrine}`} className="tab-sheet__item tab-sheet__link" onClick={close}>
              <Store size={18} strokeWidth={1.8} />
              <span>Ma vitrine</span>
            </NavLink>
          )}
          {/* « Passer Pro » quitte la barre du haut sur téléphone : il vit ici (Uriel, 05/11/2026). */}
          {!pro && (
            <NavLink to="/pro" className="tab-sheet__item tab-sheet__link" onClick={close}>
              <ProBadge />
              <span>Devenir Éclaireur</span>
            </NavLink>
          )}
          <NavLink to="/bilans" className="tab-sheet__item tab-sheet__link" onClick={close}>
            <ChartColumn size={18} strokeWidth={1.8} />
            <span>Mes bilans</span>
          </NavLink>
          <NavLink to="/reglages" className="tab-sheet__item tab-sheet__link" onClick={close}>
            <Settings size={18} strokeWidth={1.8} />
            <span>Réglages</span>
          </NavLink>
          <NavLink to="/nouveautes" className="tab-sheet__item tab-sheet__link" onClick={close}>
            <span className="version-line__bell">
              <Bell size={18} strokeWidth={1.8} />
              {updatesUnread && <span className="version-line__dot" />}
            </span>
            <span className="tab-sheet__grow">Nouveautés</span>
            <span className="tab-sheet__version">Fellowship {__APP_VERSION__}</span>
          </NavLink>
          <InstallMenuItem variant="sheet" onDone={close} />
          <NavLink
            to="/bienvenue?nouvelle-enseigne"
            className="tab-sheet__item tab-sheet__link"
            onClick={close}
          >
            <Plus size={18} strokeWidth={1.8} />
            <span>Créer un compte exposant</span>
          </NavLink>
          {person?.role === 'admin' && (
            <NavLink to={ADMIN_HOME} className="tab-sheet__item tab-sheet__link" onClick={close}>
              <Shield size={18} strokeWidth={1.8} />
              <span>Administration</span>
            </NavLink>
          )}
          <button
            type="button"
            className="tab-sheet__item tab-sheet__link"
            onClick={() => {
              close()
              void signOut().then(() => {
                go('/connexion')
              })
            }}
          >
            <LogOut size={18} strokeWidth={1.8} />
            <span>Se déconnecter</span>
          </button>
          <div className="tab-sheet__theme">
            <ThemeSwitch />
            <LegalLink onClick={close} />
          </div>
        </div>
      </dialog>
      <nav
        className={chatting ? 'tab-bar tab-bar--away' : 'tab-bar'}
        aria-label="Navigation"
        inert={chatting}
      >
        {TABS.map(({ to, label, Icon }) => {
          const badge = to === '/communaute' ? community : to === '/festivals' ? explore : null
          // Sans Conquérant, le copilote est flouté, à sa propre adresse (Uriel, 21/12/2026).
          const locked = to === '/' && copilot !== '/'
          const content = (
            <>
              <Icon size={22} strokeWidth={1.75} />
              <span>{label}</span>
              {badge && <span className="tab-bar__dot" aria-label={badge.label} />}
              {locked && (
                <Lock
                  className="tab-bar__lock"
                  size={11}
                  strokeWidth={2.4}
                  aria-label="Conquérant"
                />
              )}
            </>
          )
          return (
            <NavLink
              key={label}
              to={to === '/' ? copilot : to}
              end={to === '/'}
              className={({ isActive }) =>
                isActive ? 'tab-bar__item tab-bar__item--active' : 'tab-bar__item'
              }
            >
              {content}
            </NavLink>
          )
        })}
        <button
          type="button"
          className="tab-bar__item"
          aria-expanded={open}
          onClick={() => {
            setOpen(true)
          }}
        >
          <Avatar className="tab-bar__avatar" src={actor?.avatarUrl} name={actor?.label} />
          <span>Moi</span>
          {updatesUnread && <span className="tab-bar__dot" aria-label="Une nouveauté à lire" />}
        </button>
      </nav>
    </>
  )
}
