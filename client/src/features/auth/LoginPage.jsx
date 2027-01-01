import { useState } from 'react'
import { CircleCheckIcon, EarthIcon, HomeIcon, MoonIcon, SunIcon } from '../../components/icons/index.js'
import Button from '../../components/ui/Button.jsx'
import IconButton from '../../components/ui/IconButton.jsx'
import { ApiError, signIn } from './authApi.js'

function getErrorKey(error) {
  if (error instanceof ApiError && error.status === 401) return 'invalidCredentials'
  if (error instanceof ApiError && error.status === 429) return 'tooManyLoginAttempts'
  return 'authUnavailable'
}

function LoginPage({
  copy,
  language,
  isDark,
  onLanguageChange,
  onThemeChange,
  onLogin,
  initialError,
}) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errorKey, setErrorKey] = useState(initialError ? 'authUnavailable' : '')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const errorMessage = errorKey ? copy[errorKey] : ''

  async function handleSubmit(event) {
    event.preventDefault()
    setErrorKey('')
    setIsSubmitting(true)

    try {
      const session = await signIn(email.trim(), password)
      onLogin(session)
    } catch (error) {
      setErrorKey(getErrorKey(error))
    } finally {
      setIsSubmitting(false)
    }
  }

  const languageLabel = language === 'fa' ? copy.switchToEnglish : copy.switchToPersian

  return (
    <main className="min-h-screen bg-base-200 p-3 sm:p-6">
      <div className="mx-auto grid min-h-[calc(100dvh-1.5rem)] max-w-6xl overflow-hidden rounded-box border border-base-300 bg-base-100 shadow-xl sm:min-h-[calc(100dvh-3rem)] md:grid-cols-2">
        <section className="flex flex-col justify-center px-6 py-8 sm:px-10 lg:px-16">
          <header className="mb-12 flex items-center justify-between gap-3">
            <a className="flex items-center gap-3 text-base-content" href="/" aria-label="TeamFlow">
              <span className="grid size-11 place-items-center rounded-2xl bg-primary text-primary-content shadow-md">
                <HomeIcon className="animated-icon-root" size={24} aria-hidden="true" />
              </span>
              <span className="text-xl font-bold tracking-tight">TeamFlow</span>
            </a>
            <div className="flex items-center gap-1">
              <IconButton
                label={languageLabel}
                className="ui-language-button"
                onClick={onLanguageChange}
              >
                <EarthIcon className="animated-icon-root" size={18} aria-hidden="true" />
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
            </div>
          </header>

          <div className="mx-auto w-full max-w-md">
            <h1 className="text-3xl font-bold tracking-tight">{copy.loginHeading}</h1>
            <p className="mt-3 text-sm text-base-content/60">{copy.loginDescription}</p>

            <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
              <label className="form-control w-full gap-2">
                <span className="label-text font-semibold">{copy.loginEmail}</span>
                <input
                  className="input w-full border border-base-300 bg-base-100 text-base-content shadow-sm focus:border-primary focus:outline-none"
                  type="email"
                  name="email"
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck="false"
                  dir="ltr"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value)
                    setErrorKey('')
                  }}
                  required
                />
              </label>

              <label className="form-control w-full gap-2">
                <span className="label-text font-semibold">{copy.loginPassword}</span>
                <input
                  className="input w-full border border-base-300 bg-base-100 text-base-content shadow-sm focus:border-primary focus:outline-none"
                  type="password"
                  name="password"
                  autoComplete="current-password"
                  dir="ltr"
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value)
                    setErrorKey('')
                  }}
                  required
                />
              </label>

              {errorMessage && (
                <p className="alert alert-error py-3 text-sm" role="alert">
                  {errorMessage}
                </p>
              )}

              <Button
                variant="primary"
                type="submit"
                className="w-full"
                disabled={isSubmitting}
              >
                <span className="button-content">
                  {isSubmitting && <span className="loading loading-spinner loading-sm" aria-hidden="true" />}
                  <span className="button-label">
                    {isSubmitting ? copy.loggingIn : copy.loginSubmit}
                  </span>
                </span>
              </Button>
            </form>
          </div>
        </section>

        <aside className="relative hidden overflow-hidden bg-gradient-to-br from-primary via-primary to-success p-10 text-primary-content md:flex md:flex-col md:justify-end lg:p-14">
          <div className="pointer-events-none absolute -end-24 -top-24 size-80 rounded-full border border-white/15" />
          <div className="pointer-events-none absolute -end-8 -top-8 size-48 rounded-full border border-white/20" />
          <div className="relative max-w-lg">
            <div className="mb-6 flex items-center gap-3 text-sm font-semibold text-white/80">
              <CircleCheckIcon className="animated-icon-root" size={20} aria-hidden="true" />
              <span>{copy.workspaceName}</span>
            </div>
            <h2 className="text-3xl font-bold leading-relaxed lg:text-4xl">
              {copy.loginHeroTitle}
            </h2>
            <p className="mt-4 max-w-md text-base leading-relaxed text-white/80">
              {copy.loginHeroDescription}
            </p>
          </div>
        </aside>
      </div>
    </main>
  )
}

export default LoginPage
