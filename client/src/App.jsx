import { useEffect, useState } from 'react'
import Sidebar from './components/layout/Sidebar.jsx'
import Topbar from './components/layout/Topbar.jsx'
import KanbanBoard from './features/board/KanbanBoard.jsx'
import { translations } from './i18n/translations.js'

function App() {
  const [language, setLanguage] = useState('fa')
  const [theme, setTheme] = useState('teamflow-light')
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false)
  const isPersian = language === 'fa'
  const isDark = theme === 'teamflow-dark'
  const copy = translations[language]

  useEffect(() => {
    document.documentElement.lang = language
    document.documentElement.dir = isPersian ? 'rtl' : 'ltr'
  }, [isPersian, language])

  useEffect(() => {
    if (!isMobileNavOpen) return undefined

    const previousOverflow = document.body.style.overflow
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setIsMobileNavOpen(false)
    }
    const desktopViewport = window.matchMedia('(min-width: 1024px)')
    const handleViewportChange = (event) => {
      if (event.matches) setIsMobileNavOpen(false)
    }

    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', handleKeyDown)
    desktopViewport.addEventListener('change', handleViewportChange)

    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', handleKeyDown)
      desktopViewport.removeEventListener('change', handleViewportChange)
    }
  }, [isMobileNavOpen])

  return (
    <div data-theme={theme} className="min-h-screen bg-base-200 text-base-content">
      <Sidebar
        copy={copy}
        language={language}
        isOpen={isMobileNavOpen}
        onClose={() => setIsMobileNavOpen(false)}
      />
      <main id="overview" className="min-h-screen lg:ps-64">
        <Topbar
          copy={copy}
          isPersian={isPersian}
          isDark={isDark}
          isMobileNavOpen={isMobileNavOpen}
          onMenuClick={() => setIsMobileNavOpen((isOpen) => !isOpen)}
          onLanguageChange={() => setLanguage(isPersian ? 'en' : 'fa')}
          onThemeChange={() => setTheme(isDark ? 'teamflow-light' : 'teamflow-dark')}
        />
        <KanbanBoard copy={copy} language={language} />
      </main>
    </div>
  )
}

export default App
