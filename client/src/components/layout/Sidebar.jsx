import { MoreHorizontal, X } from 'lucide-react'
import { currentUser } from '../../data/demoBoard.js'
import AvatarGroup from '../ui/AvatarGroup.jsx'
import Button from '../ui/Button.jsx'
import { HomeIcon, LayersIcon, SettingsIcon, UsersIcon } from '../icons/index.js'

function Sidebar({ copy, language, isOpen, onClose }) {
  const navigationItems = [
    { href: '#overview', label: copy.overview, icon: HomeIcon, active: true },
    { href: '#tasks', label: copy.myTasks, icon: LayersIcon },
    { href: '#team', label: copy.team, icon: UsersIcon },
  ]

  return (
    <>
      {isOpen && (
        <button
          type="button"
          className="app-sidebar-backdrop lg:hidden"
          aria-label={copy.closeNavigation}
          onClick={onClose}
        />
      )}
      <nav
        id="app-sidebar"
        aria-label={copy.workspace}
        className="app-sidebar fixed inset-y-3 start-3 z-30 flex w-[min(18rem,calc(100vw-1.5rem))] flex-col overflow-y-auto rounded-box border border-base-300 px-5 py-6 shadow-2xl lg:inset-y-0 lg:start-0 lg:w-64 lg:rounded-none lg:border-e lg:border-y-0 lg:border-s-0 lg:shadow-none"
        data-open={isOpen}
      >
        <div className="mb-10 flex items-center justify-between gap-2">
          <a className="flex min-w-0 items-center gap-3 px-2" href="/" aria-label="TeamFlow">
            <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-primary text-primary-content">
              <HomeIcon className="animated-icon-root" size={24} />
            </span>
            <span className="truncate text-xl font-bold tracking-tight">TeamFlow</span>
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

        <p className="px-3 text-xs font-semibold text-base-content/50">{copy.workspace}</p>
        <Button className="sidebar-workspace">
          <span>{copy.workspaceName}</span>
          <MoreHorizontal size={18} aria-hidden="true" />
        </Button>

        <div className="sidebar-navigation menu w-full gap-1 p-0">
          {navigationItems.map(({ href, label, icon: Icon, active }) => (
            <a
              className={`sidebar-link${active ? ' sidebar-active' : ''}`}
              href={href}
              key={href}
              aria-current={active ? 'page' : undefined}
              onClick={onClose}
            >
              <span className="sidebar-link-content">
                <span className="sidebar-link-icon grid size-6 shrink-0 place-items-center" aria-hidden="true">
                  <Icon className="animated-icon-root" size={24} />
                </span>
                <span className="sidebar-link-label">{label}</span>
              </span>
            </a>
          ))}
        </div>

        <div className="mt-auto">
          <button type="button" className="sidebar-link">
            <span className="sidebar-link-content">
              <span className="sidebar-link-icon grid size-6 shrink-0 place-items-center" aria-hidden="true">
                <SettingsIcon className="animated-icon-root" size={24} />
              </span>
              <span className="sidebar-link-label">{copy.settings}</span>
            </span>
          </button>
          <div className="mt-5 flex items-center gap-3 border-t border-base-300 px-2 pt-5">
            <AvatarGroup
              members={[currentUser]}
              language={language}
              label={copy.profile}
              className="profile-avatar"
            />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">Shahab Arshi</p>
              <p className="text-xs text-base-content/55">shahab@example.com</p>
            </div>
          </div>
        </div>
      </nav>
    </>
  )
}

export default Sidebar
