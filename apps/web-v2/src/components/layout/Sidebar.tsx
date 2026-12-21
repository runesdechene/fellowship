/**
 * QUOI     — la barre latérale : repli, marque, carte de compte, les entrées de la maquette, et le
 *            fil « Activité de la plateforme », la ligne de version (les Nouveautés) l'interrupteur
 *            Clair / Sombre et le lien vers les pages légales en bas.
 * POURQUOI — la navigation est une liste figée (NAV_ITEMS), dans l'ordre de la maquette ; « Ma
 *            vitrine » s'y glisse avant Réglages quand l'acteur actif en a une (Uriel, 11/10/2026 :
 *            on ne pouvait pas accéder à sa propre vitrine).
 *            En mode admin (une adresse `/admin…`, choisie dans le sélecteur d'identité), la barre
 *            garde son allure et ne liste que les sections de l'administration (Uriel, 16/10/2026).
 *            Même chose dans la zone Reporting (`/reporting…`) : Décades et Réglages (09/11/2026).
 * ATTENTION — Signalements porte le nombre en attente (maquette 2338:23), relu à chaque changement
 *            d'adresse ; Communauté, en rouge, les demandes d'ami en attente (Uriel, 19/10/2026).
 */
import {
  CalendarDays,
  CircleGauge,
  CircleHelp,
  Flag,
  Mail,
  Megaphone,
  MessageSquare,
  PanelRightClose,
  PanelRightOpen,
  ReceiptText,
  Settings,
  SquareKanban,
  House,
  Lock,
  Store,
  Tag,
  Sunrise,
  Target,
  Tent,
  Users,
  ArrowLeftRight,
} from 'lucide-react'
import { useHome } from '@/lib/useHome'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { isAdminPath } from '@/lib/admin-mode'
import {
  isReportingPath,
  REPORTING_FLUX,
  REPORTING_HOME,
  REPORTING_RECAP,
  REPORTING_SETTINGS,
} from '@/lib/reporting-zone'
import { LegalLink } from '@/components/ui/LegalLink'
import { ThemeSwitch } from '@/components/ui/ThemeSwitch'
import { Wordmark } from '@/components/ui/Wordmark'
import { useAuth } from '@/lib/auth'
import type { NavBadge } from '@/lib/network'
import { NetworkActivity } from '@/features/activity/NetworkActivity'
import { usePendingReports } from '@/features/admin-moderation/usePendingReports'
import { AccountSwitcher } from './AccountSwitcher'
import { VersionLine } from './VersionLine'

/**
 * Les entrées de la maquette, Copilote en tête (à la place du tableau de bord, 20/12/2026), puis
 * Réglages (Uriel, 10/10/2026).
 */
interface NavItem {
  to: string
  label: string
  Icon: typeof Tent
}

const NAV_ITEMS: readonly NavItem[] = [
  { to: '/', label: 'Copilote', Icon: CircleGauge },
  { to: '/festivals', label: 'Festivals', Icon: Tent },
  { to: '/calendrier', label: 'Calendrier', Icon: CalendarDays },
  { to: '/communaute', label: 'Ma communauté', Icon: Users },
  { to: '/reglages', label: 'Réglages', Icon: Settings },
]

/** La navigation de l'acteur actif : « Ma vitrine » avant Réglages, s'il en a une. */
function navFor(vitrine: string | null | undefined): NavItem[] {
  if (!vitrine) return [...NAV_ITEMS]
  const mine = { to: `/${vitrine}`, label: 'Ma vitrine', Icon: Store }
  return [...NAV_ITEMS.slice(0, -1), mine, ...NAV_ITEMS.slice(-1)]
}

/** Les sections de l'administration ; « Comptes » reste allumé sur les fiches qui en descendent. */
const ADMIN_ITEMS = [
  { to: '/admin/accueil', label: 'Accueil', Icon: House, prefixes: ['/admin/accueil'] },
  { to: '/admin/taches', label: 'Tâches', Icon: SquareKanban, prefixes: ['/admin/taches'] },
  {
    to: '/admin/comptes',
    label: 'Comptes',
    Icon: Users,
    prefixes: ['/admin/comptes', '/admin/enseignes', '/admin/personnes'],
  },
  {
    to: '/admin/prospection',
    label: 'Prospection',
    Icon: Sunrise,
    prefixes: ['/admin/prospection'],
  },
  { to: '/admin/prospects', label: 'Prospects', Icon: Target, prefixes: ['/admin/prospects'] },
  {
    to: '/admin/signalements',
    label: 'Signalements',
    Icon: Flag,
    prefixes: ['/admin/signalements'],
  },
  {
    to: '/admin/evenements',
    label: 'Événements',
    Icon: CalendarDays,
    prefixes: ['/admin/evenements'],
  },
  { to: '/admin/categories', label: 'Catégories', Icon: Tag, prefixes: ['/admin/categories'] },
  {
    to: '/admin/temoignages',
    label: 'Témoignages',
    Icon: MessageSquare,
    prefixes: ['/admin/temoignages'],
  },
  {
    to: '/admin/mises-a-jour',
    label: 'Mises à jour',
    Icon: Megaphone,
    prefixes: ['/admin/mises-a-jour'],
  },
  { to: '/admin/faq', label: 'FAQ', Icon: CircleHelp, prefixes: ['/admin/faq'] },
] as const

/** La zone Reporting de l'enseigne active : ses pages (maquettes 2795:233, 2814:467 ; Flux : artifact du 01/12/2026). */
const REPORTING_ITEMS = [
  { to: REPORTING_HOME, label: 'Décades', Icon: ReceiptText },
  { to: REPORTING_FLUX, label: 'Flux', Icon: ArrowLeftRight },
  { to: REPORTING_RECAP, label: 'Récap', Icon: Mail },
  { to: REPORTING_SETTINGS, label: 'Réglages', Icon: Settings },
] as const

interface SidebarProps {
  collapsed: boolean
  onToggle: () => void
  community: NavBadge | null
  explore: NavBadge | null
  /** Les notes du copilote : un chiffre discret, sans couleur (Uriel, 21/12/2026). */
  notes: number
  updatesUnread: boolean
}

export function Sidebar({
  collapsed,
  onToggle,
  community,
  explore,
  updatesUnread,
  notes,
}: SidebarProps) {
  const ToggleIcon = collapsed ? PanelRightClose : PanelRightOpen
  const { actor, entities } = useAuth()
  const { pathname, search } = useLocation()
  const { copilot } = useHome()
  const items = navFor(entities.find((entity) => entity.actor_id === actor?.id)?.public_slug)
  const adminMode = isAdminPath(pathname)
  const reportingMode = isReportingPath(pathname)
  const pendingReports = usePendingReports(adminMode ? pathname + search : '')

  return (
    <aside className="sidebar">
      <button
        type="button"
        className="sidebar__collapse"
        onClick={onToggle}
        aria-expanded={!collapsed}
        aria-label={collapsed ? 'Déplier le menu' : 'Replier le menu'}
      >
        <ToggleIcon size={17} strokeWidth={1.75} />
      </button>

      {/* La marque écrite, comme sur la landing ; repliée, le pictogramme seul (sidebar.css).
          Elle ramène au copilote, comme le logo de tout site. */}
      <Link to="/" className="sidebar__home" aria-label="Fellowship, copilote">
        <Wordmark className="sidebar__logo" badge="Exposant" />
      </Link>

      <AccountSwitcher collapsed={collapsed} onExpand={onToggle} />

      {reportingMode ? (
        <nav className="sidebar__nav">
          {REPORTING_ITEMS.map(({ to, label, Icon }) => (
            <NavLink
              key={to}
              to={to}
              end
              className={({ isActive }) =>
                isActive ? 'sidebar__item sidebar__item--active' : 'sidebar__item'
              }
            >
              <Icon className="sidebar__item-icon" size={24} strokeWidth={1.75} />
              <span className="sidebar__item-label">{label}</span>
            </NavLink>
          ))}
        </nav>
      ) : adminMode ? (
        <nav className="sidebar__nav">
          {ADMIN_ITEMS.map(({ to, label, Icon, prefixes }) => {
            const active = prefixes.some((prefix) => pathname.startsWith(prefix))
            return (
              <NavLink
                key={to}
                to={to}
                className={active ? 'sidebar__item sidebar__item--active' : 'sidebar__item'}
                aria-current={active ? 'page' : undefined}
              >
                <Icon className="sidebar__item-icon" size={24} strokeWidth={1.75} />
                <span className="sidebar__item-label">{label}</span>
                {to === '/admin/signalements' && pendingReports > 0 && (
                  <span className="sidebar__count">{pendingReports}</span>
                )}
              </NavLink>
            )
          })}
        </nav>
      ) : (
        <nav className="sidebar__nav">
          {items.map(({ to, label, Icon }) => {
            const badge = to === '/communaute' ? community : to === '/festivals' ? explore : null
            // Sans Conquérant, le copilote est flouté, à sa propre adresse (Uriel, 21/12/2026).
            const locked = to === '/' && copilot !== '/'
            const content = (
              <>
                <Icon className="sidebar__item-icon" size={24} strokeWidth={1.75} />
                <span className="sidebar__item-label">{label}</span>
                {locked && (
                  <Lock
                    className="sidebar__lock"
                    size={14}
                    strokeWidth={2}
                    aria-label="Conquérant"
                  />
                )}
                {to === '/' && !locked && notes > 0 && (
                  <span className="sidebar__count">{notes}</span>
                )}
                {badge && (
                  <span className="sidebar__count sidebar__count--alert" aria-label={badge.label}>
                    {badge.text}
                  </span>
                )}
              </>
            )

            return (
              <NavLink
                key={label}
                to={to === '/' ? copilot : to}
                end={to === '/'}
                className={({ isActive }) =>
                  isActive ? 'sidebar__item sidebar__item--active' : 'sidebar__item'
                }
              >
                {content}
              </NavLink>
            )
          })}
        </nav>
      )}

      <div className="sidebar__foot">
        {/* En admin, le fil vit sur l'accueil : ici il débordait sur la navigation des petits écrans. */}
        {!collapsed && !adminMode && !reportingMode && <NetworkActivity />}
        <VersionLine unread={updatesUnread} />
        <ThemeSwitch compact={collapsed} />
        {!collapsed && <LegalLink />}
      </div>
    </aside>
  )
}
