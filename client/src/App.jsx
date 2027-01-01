import { useEffect, useState } from "react";
import Sidebar from "./components/layout/Sidebar.jsx";
import Topbar from "./components/layout/Topbar.jsx";
import KanbanBoard from "./features/board/KanbanBoard.jsx";
import AdminUsers from "./features/admin/AdminUsers.jsx";
import { ApiError, getCurrentUser } from "./features/auth/authApi.js";
import LoginPage from "./features/auth/LoginPage.jsx";
import { translations } from "./i18n/translations.js";

const SESSION_KEY = "teamflow.session";

function readStoredSession() {
  const serialized = window.sessionStorage.getItem(SESSION_KEY);
  if (!serialized) return null;

  try {
    const session = JSON.parse(serialized);
    if (session && typeof session.token === "string") return session;
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
  }

  window.sessionStorage.removeItem(SESSION_KEY);
  return null;
}

function App() {
  const [language, setLanguage] = useState("fa");
  const [theme, setTheme] = useState("teamflow-light");
  const [authStatus, setAuthStatus] = useState(() =>
    readStoredSession() ? "checking" : "anonymous",
  );
  const [session, setSession] = useState(null);
  const [authError, setAuthError] = useState(false);
  const [activeView, setActiveView] = useState(() =>
    window.location.hash === "#my-tasks"
      ? "myTasks"
      : window.location.hash === "#admin-users"
        ? "adminUsers"
        : "overview",
  );
  const [isDrawerExpanded, setIsDrawerExpanded] = useState(false);
  const isPersian = language === "fa";
  const isDark = theme === "teamflow-dark";
  const copy = translations[language];

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = isPersian ? "rtl" : "ltr";
  }, [isPersian, language]);

  useEffect(() => {
    let isActive = true;
    const storedSession = readStoredSession();

    if (!storedSession) {
      return;
    }

    getCurrentUser(storedSession.token)
      .then((user) => {
        if (!isActive) return;
        const verifiedSession = { ...storedSession, user };
        window.sessionStorage.setItem(
          SESSION_KEY,
          JSON.stringify(verifiedSession),
        );
        setSession(verifiedSession);
        setAuthStatus("authenticated");
      })
      .catch((error) => {
        if (!isActive) return;

        if (error instanceof ApiError && error.status === 401) {
          window.sessionStorage.removeItem(SESSION_KEY);
        } else {
          setAuthError(true);
        }
        setAuthStatus("anonymous");
      });

    return () => {
      isActive = false;
    };
  }, []);

  useEffect(() => {
    const handleHistoryChange = () => {
      setActiveView(
        window.location.hash === "#my-tasks"
          ? "myTasks"
          : window.location.hash === "#admin-users"
            ? "adminUsers"
            : "overview",
      );
    };
    window.addEventListener("hashchange", handleHistoryChange);
    return () => window.removeEventListener("hashchange", handleHistoryChange);
  }, []);

  useEffect(() => {
    const desktopViewport = window.matchMedia("(min-width: 1024px)");
    const previousOverflow = document.body.style.overflow;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setIsDrawerExpanded(false);
    };
    const handleViewportChange = () => setIsDrawerExpanded(false);

    if (isDrawerExpanded) {
      document.addEventListener("keydown", handleKeyDown);
    }
    if (isDrawerExpanded && !desktopViewport.matches) {
      document.body.style.overflow = "hidden";
    }
    desktopViewport.addEventListener("change", handleViewportChange);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
      desktopViewport.removeEventListener("change", handleViewportChange);
    };
  }, [isDrawerExpanded]);

  function closeNavigationOnMobile() {
    if (!window.matchMedia("(min-width: 1024px)").matches) {
      setIsDrawerExpanded(false);
    }
  }

  function navigateToView(view) {
    setActiveView(view);
    const hash =
      view === "myTasks"
        ? "#my-tasks"
        : view === "adminUsers"
          ? "#admin-users"
        : view === "team"
          ? "#team"
          : "#overview";
    if (window.location.hash !== hash) window.history.pushState(null, "", hash);
  }

  function handleLogin(nextSession) {
    window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(nextSession));
    setSession(nextSession);
    setAuthError(false);
    setAuthStatus("authenticated");
  }

  function handleLogout() {
    window.sessionStorage.removeItem(SESSION_KEY);
    setSession(null);
    setAuthStatus("anonymous");
    setAuthError(false);
    setActiveView("overview");
    setIsDrawerExpanded(false);
    window.history.replaceState(null, "", window.location.pathname);
  }

  if (authStatus === "checking") {
    return (
      <div
        data-theme={theme}
        className="grid min-h-screen place-items-center bg-base-200 px-5 text-sm text-base-content/65"
        role="status"
      >
        {copy.checkingSession}
      </div>
    );
  }

  if (authStatus === "anonymous") {
    return (
      <div data-theme={theme}>
        <LoginPage
          copy={copy}
          language={language}
          isDark={isDark}
          onLanguageChange={() => setLanguage(isPersian ? "en" : "fa")}
          onThemeChange={() =>
            setTheme(isDark ? "teamflow-light" : "teamflow-dark")
          }
          onLogin={handleLogin}
          initialError={authError}
        />
      </div>
    );
  }

  const currentUser = {
    id: session.user.id ?? session.user._id,
    label: { fa: session.user.name, en: session.user.name },
    color: "avatar-success",
    name: session.user.name,
    email: session.user.email,
    role: session.user.role,
  };

  return (
    <div
      data-theme={theme}
      className="min-h-screen bg-base-200 text-base-content"
    >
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
              onLanguageChange={() => setLanguage(isPersian ? "en" : "fa")}
              onThemeChange={() =>
                setTheme(isDark ? "teamflow-light" : "teamflow-dark")
              }
            />
            {activeView === "adminUsers" &&
            currentUser.role === "administrator" ? (
              <AdminUsers
                token={session.token}
                copy={copy}
              />
            ) : (
              <KanbanBoard copy={copy} language={language} view={activeView} />
            )}
          </main>
        </div>
        <Sidebar
          copy={copy}
          language={language}
          currentUser={currentUser}
          view={activeView}
          onNavigate={navigateToView}
          onClose={closeNavigationOnMobile}
          onLogout={handleLogout}
        />
      </div>
    </div>
  );
}

export default App;
