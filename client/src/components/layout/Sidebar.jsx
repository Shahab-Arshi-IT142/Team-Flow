import { MoreHorizontal } from 'lucide-react'
import { currentUser } from '../../data/demoBoard.js'
import AvatarGroup from '../ui/AvatarGroup.jsx'
import Button from '../ui/Button.jsx'
import { HomeIcon, LayersIcon, SettingsIcon, UsersIcon } from '../icons/index.js'

function Sidebar({ copy, language }) {
  const navigationItems = [
    { href: '#overview', label: copy.overview, icon: HomeIcon, active: true },
    { href: '#tasks', label: copy.myTasks, icon: LayersIcon },
    { href: '#team', label: copy.team, icon: UsersIcon },
  ]

  return (
    <aside className="app-sidebar fixed inset-y-0 start-0 z-10 hidden w-64 flex-col border-e border-base-300 px-5 py-6 lg:flex">
      <a className="mb-10 flex items-center gap-3 px-2" href="/" aria-label="TeamFlow">
        <span className="grid size-10 place-items-center rounded-2xl bg-primary text-primary-content">
          <HomeIcon className="animated-icon-root" size={24} />
        </span>
        <span className="text-xl font-bold tracking-tight">TeamFlow</span>
      </a>

      <p className="px-3 text-xs font-semibold text-base-content/50">{copy.workspace}</p>
      <Button className="sidebar-workspace">
        <span>{copy.workspaceName}</span>
        <MoreHorizontal size={18} aria-hidden="true" />
      </Button>

      <nav className="sidebar-navigation" aria-label={copy.workspace}>
        {navigationItems.map(({ href, label, icon: Icon, active }) => (
          <a
            className={`sidebar-link${active ? ' sidebar-active' : ''}`}
            href={href}
            key={href}
            aria-current={active ? 'page' : undefined}
          >
            <span className="sidebar-link-content">
              <span className="sidebar-link-icon grid size-6 shrink-0 place-items-center" aria-hidden="true">
                <Icon className="animated-icon-root" size={24} />
              </span>
              <span className="sidebar-link-label">{label}</span>
            </span>
          </a>
        ))}
      </nav>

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
    </aside>
  )
}

export default Sidebar
