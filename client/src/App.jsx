import { useEffect, useState } from 'react'
import Sidebar from './components/layout/Sidebar.jsx'
import Topbar from './components/layout/Topbar.jsx'
import KanbanBoard from './features/board/KanbanBoard.jsx'
import { translations } from './i18n/translations.js'

function App() {
  const [language, setLanguage] = useState('fa')
  const [theme, setTheme] = useState('teamflow-light')
  const isPersian = language === 'fa'
  const isDark = theme === 'teamflow-dark'
  const copy = translations[language]

  useEffect(() => {
    document.documentElement.lang = language
    document.documentElement.dir = isPersian ? 'rtl' : 'ltr'
  }, [isPersian, language])

  return (
    <div data-theme={theme} className="min-h-screen bg-base-200 text-base-content">
      <Sidebar copy={copy} language={language} />
      <main id="overview" className="min-h-screen lg:ps-64">
        <Topbar
          copy={copy}
          isPersian={isPersian}
          isDark={isDark}
          onLanguageChange={() => setLanguage(isPersian ? 'en' : 'fa')}
          onThemeChange={() => setTheme(isDark ? 'teamflow-light' : 'teamflow-dark')}
        />
        <KanbanBoard copy={copy} language={language} />
      </main>
    </div>
  )
}

export default App
