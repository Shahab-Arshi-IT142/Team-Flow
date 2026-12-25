import Button from '../ui/Button.jsx'
import IconButton from '../ui/IconButton.jsx'
import { BellIcon, EarthIcon, MenuIcon, MoonIcon, SearchIcon, SunIcon } from '../icons/index.js'

function Topbar({
  copy,
  isPersian,
  isDark,
  isDrawerExpanded,
  onMenuClick,
  onLanguageChange,
  onThemeChange,
}) {
  const languageLabel = isPersian ? copy.switchToEnglish : 'Switch language to Persian'

  return (
    <header className="navbar sticky top-0 z-[5] flex h-[76px] w-full items-center justify-between border-b border-base-300 bg-base-100/95 px-5 backdrop-blur md:px-8">
      <div className="flex min-w-0 items-center gap-2">
        <IconButton
          label={isDrawerExpanded ? copy.closeNavigation : copy.openNavigation}
          className="btn btn-ghost btn-square drawer-button mobile-navigation-toggle"
          aria-expanded={isDrawerExpanded}
          aria-controls="app-sidebar"
          onClick={onMenuClick}
        >
          <MenuIcon className="animated-icon-root" size={20} isOpen={isDrawerExpanded} aria-hidden="true" />
        </IconButton>
        <div className="min-w-0">
          <p className="text-xs text-base-content/50">{copy.project}</p>
          <p className="truncate text-sm font-semibold">{copy.projectName}</p>
        </div>
      </div>
      <div className="flex items-center gap-2 sm:gap-3">
        <Button variant="search" className="hidden sm:inline-flex">
          <span className="button-content">
            <SearchIcon className="animated-icon-root" size={18} aria-hidden="true" />
            <span className="button-label">{copy.search}</span>
          </span>
        </Button>
        <IconButton label={copy.notifications}>
          <BellIcon className="animated-icon-root" size={18} aria-hidden="true" />
        </IconButton>
        <IconButton
          label={isDark ? copy.lightTheme : copy.darkTheme}
          onClick={onThemeChange}
        >
          {isDark ? (
            <SunIcon className="animated-icon-root" size={18} aria-hidden="true" />
          ) : (
            <MoonIcon className="animated-icon-root" size={18} aria-hidden="true" />
          )}
        </IconButton>
        <IconButton
          label={languageLabel}
          className="ui-language-button"
          onClick={onLanguageChange}
        >
          <EarthIcon className="animated-icon-root" size={18} aria-hidden="true" />
        </IconButton>
      </div>
    </header>
  )
}

export default Topbar
