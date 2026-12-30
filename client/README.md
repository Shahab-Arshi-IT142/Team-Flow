# TeamFlow client

The client is a React application built with Vite, Tailwind CSS, and daisyUI.

## Source structure

```text
src/
  App.jsx                     App composition and global language/theme state
  main.jsx                    React entry point
  index.css                   Theme tokens and shared component styles
  components/
    icons/                    Reusable JSX icons, exported through index.js
    layout/                   App-wide layout such as the sidebar and topbar
    ui/                       Shared buttons and member avatars
  data/                       Temporary local/demo data
  features/
    board/                    Kanban board, columns, and task cards
    my-tasks/                 Assigned work, completion actions, and review history
  i18n/                       Persian and English copy
  assets/                     Imported images, fonts, and other static resources
```

Keep feature-specific UI and behavior inside `features/<feature>`. Move a
component to `components/ui` only when it is shared by multiple features.
Replace the demo data in `data/` with API responses when the backend is ready.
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
