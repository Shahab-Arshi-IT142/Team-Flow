import { LogOut, MoreHorizontal, X } from 'lucide-react'
import AvatarGroup from '../ui/AvatarGroup.jsx'
import Button from '../ui/Button.jsx'
import { HomeIcon, LayersIcon, SettingsIcon, UsersIcon } from '../icons/index.js'

function Sidebar({ copy, language, currentUser, view, onNavigate, onClose, onLogout }) {
  const tooltipPosition = language === 'fa'
    ? 'is-drawer-close:tooltip-left'
    : 'is-drawer-close:tooltip-right'
  const navigationItems = [
    { href: '#overview', label: copy.overview, icon: HomeIcon, view: 'overview' },
    { href: '#my-tasks', label: copy.myTasks, icon: LayersIcon, view: 'myTasks' },
    { href: '#team', label: copy.team, icon: UsersIcon, view: 'team' },
    ...(currentUser.role === 'administrator'
      ? [{ href: '#admin-users', label: copy.adminUsers, icon: SettingsIcon, view: 'adminUsers' }]
      : []),
  ]

  return (
    <div className="drawer-side z-30 is-drawer-close:overflow-visible">
      <label
        htmlFor="app-drawer-toggle"
        aria-label={copy.closeNavigation}
        className="drawer-overlay"
      />
      <nav
        id="app-sidebar"
        aria-label={copy.workspace}
        className="app-sidebar m-3 flex min-h-[calc(100dvh-1.5rem)] w-64 max-w-[calc(100vw-2.5rem)] flex-col overflow-y-auto rounded-box border border-base-300 px-5 py-6 shadow-2xl is-drawer-close:overflow-visible is-drawer-close:w-14 is-drawer-close:px-1 is-drawer-open:w-64 lg:m-0 lg:min-h-screen lg:max-w-none lg:rounded-none lg:border-y-0 lg:border-s-0 lg:shadow-none"
      >
        <div className="mb-10 flex items-center justify-between gap-2 is-drawer-close:mb-8 is-drawer-close:justify-center">
          <a
            className={`flex min-w-0 items-center gap-3 px-2 is-drawer-close:gap-0 is-drawer-close:px-0 is-drawer-close:tooltip ${tooltipPosition}`}
            href="/"
            aria-label="TeamFlow"
            title="TeamFlow"
            data-tip="TeamFlow"
          >
            <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-primary text-primary-content">
              <HomeIcon className="animated-icon-root" size={24} />
            </span>
            <span className="truncate text-xl font-bold tracking-tight is-drawer-close:hidden">TeamFlow</span>
          </a>
          <button
            type="button"
            className="btn btn-ghost btn-square btn-sm text-white lg:hidden"
            aria-label={copy.closeNavigation}
            onClick={onClose}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <div className="is-drawer-close:hidden">
          <p className="px-3 text-xs font-semibold text-base-content/50">{copy.workspace}</p>
          <Button className="sidebar-workspace">
            <span>{copy.workspaceName}</span>
            <MoreHorizontal size={18} aria-hidden="true" />
          </Button>
        </div>

        <div className="sidebar-navigation menu w-full gap-1 p-0">
          {navigationItems.map(({ href, label, icon: Icon, view: itemView }) => {
            const active = itemView !== 'team' && view === itemView
            return (
              <a
                className={`sidebar-link is-drawer-close:tooltip ${tooltipPosition}${active ? ' sidebar-active' : ''}`}
                href={href}
                key={href}
                data-tip={label}
                title={label}
                aria-current={active ? 'page' : undefined}
                onClick={(event) => {
                  if (itemView === 'team') {
                    onClose()
                    return
                  }
                  event.preventDefault()
                  onNavigate(itemView)
                  onClose()
                }}
              >
                <span className="sidebar-link-content">
                  <span className="sidebar-link-icon grid size-6 shrink-0 place-items-center" aria-hidden="true">
                    <Icon className="animated-icon-root" size={24} />
                  </span>
                  <span className="sidebar-link-label is-drawer-close:hidden">{label}</span>
                </span>
              </a>
            )
          })}
        </div>

        <div className="mt-auto">
          <button
            type="button"
            className={`sidebar-link is-drawer-close:tooltip ${tooltipPosition}`}
            data-tip={copy.settings}
            title={copy.settings}
          >
            <span className="sidebar-link-content">
              <span className="sidebar-link-icon grid size-6 shrink-0 place-items-center" aria-hidden="true">
                <SettingsIcon className="animated-icon-root" size={24} />
              </span>
              <span className="sidebar-link-label is-drawer-close:hidden">{copy.settings}</span>
            </span>
          </button>
          <button
            type="button"
            className={`sidebar-link is-drawer-close:tooltip ${tooltipPosition}`}
            data-tip={copy.logout}
            title={copy.logout}
            onClick={onLogout}
          >
            <span className="sidebar-link-content">
              <span className="sidebar-link-icon grid size-6 shrink-0 place-items-center" aria-hidden="true">
                <LogOut size={20} />
              </span>
              <span className="sidebar-link-label is-drawer-close:hidden">{copy.logout}</span>
            </span>
          </button>
          <div
            className={`mt-5 flex items-center gap-3 border-t border-base-300 px-2 pt-5 is-drawer-close:justify-center ${tooltipPosition}`}
            data-tip={copy.profile}
            title={copy.profile}
          >
            <AvatarGroup
              members={[currentUser]}
              language={language}
              label={copy.profile}
              className="profile-avatar"
            />
            <div className="min-w-0 is-drawer-close:hidden">
              <p className="truncate text-sm font-semibold">{currentUser.name}</p>
              <p className="truncate text-xs text-base-content/55">{currentUser.email}</p>
            </div>
          </div>
        </div>
      </nav>
    </div>
  )
}

export default Sidebar
