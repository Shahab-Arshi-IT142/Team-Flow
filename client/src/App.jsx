import { useEffect, useState } from 'react'
import Sidebar from './components/layout/Sidebar.jsx'
import Topbar from './components/layout/Topbar.jsx'
import KanbanBoard from './features/board/KanbanBoard.jsx'
import { translations } from './i18n/translations.js'

function App() {
  const [language, setLanguage] = useState('fa')
  const [theme, setTheme] = useState('teamflow-light')
  const [isDrawerExpanded, setIsDrawerExpanded] = useState(false)
  const isPersian = language === 'fa'
  const isDark = theme === 'teamflow-dark'
  const copy = translations[language]

  useEffect(() => {
    document.documentElement.lang = language
    document.documentElement.dir = isPersian ? 'rtl' : 'ltr'
  }, [isPersian, language])

  useEffect(() => {
    const desktopViewport = window.matchMedia('(min-width: 1024px)')
    const previousOverflow = document.body.style.overflow
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setIsDrawerExpanded(false)
    }
    const handleViewportChange = () => setIsDrawerExpanded(false)

    if (isDrawerExpanded) {
      document.addEventListener('keydown', handleKeyDown)
    }
    if (isDrawerExpanded && !desktopViewport.matches) {
      document.body.style.overflow = 'hidden'
    }
    desktopViewport.addEventListener('change', handleViewportChange)

    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', handleKeyDown)
      desktopViewport.removeEventListener('change', handleViewportChange)
    }
  }, [isDrawerExpanded])

  function closeNavigationOnMobile() {
    if (!window.matchMedia('(min-width: 1024px)').matches) {
      setIsDrawerExpanded(false)
    }
  }

  return (
    <div data-theme={theme} className="min-h-screen bg-base-200 text-base-content">
      <div className="drawer lg:drawer-open">
        <input
          id="app-drawer-toggle"
          type="checkbox"
          className="drawer-toggle inline"
          checked={isDrawerExpanded}
          onChange={(event) => setIsDrawerExpanded(event.target.checked)}
        />
        <div className="drawer-content min-h-screen">
          <main id="overview" className="min-h-screen">
            <Topbar
              copy={copy}
              isPersian={isPersian}
              isDark={isDark}
              isDrawerExpanded={isDrawerExpanded}
              onMenuClick={() => setIsDrawerExpanded((isOpen) => !isOpen)}
              onLanguageChange={() => setLanguage(isPersian ? 'en' : 'fa')}
              onThemeChange={() => setTheme(isDark ? 'teamflow-light' : 'teamflow-dark')}
            />
            <KanbanBoard copy={copy} language={language} />
          </main>
        </div>
        <Sidebar
          copy={copy}
          language={language}
          onClose={closeNavigationOnMobile}
        />
      </div>
    </div>
  )
}

export default App
