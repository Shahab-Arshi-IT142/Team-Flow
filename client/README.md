# TeamFlow client

The client is a React application built with Vite, Tailwind CSS, and daisyUI.

## Source structure

```text
src/
  App.jsx                     App composition, auth session, and global language/theme state
  main.jsx                    React entry point
  index.css                   Theme tokens and shared component styles
  components/
    icons/                    Reusable JSX icons, exported through index.js
    layout/                   App-wide layout such as the sidebar and topbar
    ui/                       Shared buttons and member avatars
  data/                       Temporary local/demo data
  features/
    auth/                     Login-only page and API authentication helpers
    admin/                    Administrator account and assignment management
    board/                    Kanban board, columns, and task cards
    my-tasks/                 Assigned work, completion actions, and review history
  i18n/                       Persian and English copy
  assets/                     Imported images, fonts, and other static resources
```

Keep feature-specific UI and behavior inside `features/<feature>`. Move a
component to `components/ui` only when it is shared by multiple features.
The login-only page uses the backend's `/api/auth/login` and `/api/auth/me`
endpoints. Public self-registration is disabled; administrators create all
accounts through the authenticated administration area.
Set `VITE_API_URL` to the API base URL when it differs from
`http://127.0.0.1:3001/api`. The JWT is kept in `sessionStorage` and checked
again when the page is reloaded. The dashboard still uses temporary data from
`data/`; replacing it with API responses is a separate integration step.
Use `public/` for files that need a stable URL rather than a JavaScript import.
Language line-height follows the root document's `lang` attribute through the
`--app-line-height` token. Animated icons use the lucide-animated registry when
an equivalent is available; its MIT license is kept in `src/components/icons/LICENSE`.
The shadcn CLI is configured to generate JavaScript icons (`tsx: false`). Its
`ui` alias points to `src/components/icons` because lucide-animated publishes
icons as `registry:ui` items:

```sh
npx shadcn@latest add "https://lucide-animated.com/r/<icon>.json" -c client
```

Keep generated icons in `src/components/icons` and export them through
`src/components/icons/index.js`.

## Commands

Run these commands from the repository root:

```sh
npm run dev
npm run dev:client
npm run build
npm run lint
```
