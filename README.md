# Parlor

## Live site and deployment

The site is live at **https://recepmay.github.io/parlor-games/**. Every change pushed to `main` appears there automatically, a few minutes after the push.

How it is deployed:

1. `next.config.ts` builds a static site (`output: 'export'`, written to `out/`). GitHub Pages serves static files only.
2. The site lives under `/parlor-games/`, so the build needs a base path. The workflow sets `NEXT_PUBLIC_BASE_PATH` to `/<repository name>`. Locally it is empty, so `npm run dev` still runs at `http://localhost:3000`.
3. `.github/workflows/deploy.yml` runs on every push to `main` (and on demand with **Run workflow**). It first runs the quality checks (`quality.yml`: lint, stylelint, types, tests). Only if they pass does it run `npm ci` and `npm run build` and publish `out/` to GitHub Pages.
4. In the repository, **Settings → Pages → Source** is set to **GitHub Actions**. GitHub Pages needs a public repository on a free account.

Day to day: commit, push to `main`, then watch the **Actions** tab. Green means the new version is live (refresh with Ctrl+F5). A red run leaves the previous version online. Open the failed step to see the error.

100 pocket games to play alone, against the computer, with friends on one device, or online in a room. Built with Next.js 16, React 19 and TypeScript. The conventions come from `instructions/`.

## Scripts

| Script                        | Purpose                                                      |
| ----------------------------- | ------------------------------------------------------------ |
| `npm run dev`                 | Start the dev server                                         |
| `npm run build` / `npm start` | Production build and server                                  |
| `npm run lint`                | ESLint (Next, TypeScript, Perfectionist natural sorting)     |
| `npm run stylelint`           | Stylelint for SCSS                                           |
| `npm run check-types`         | `tsc --noEmit`                                               |
| `npm test`                    | Vitest (`test:watch`, `test:coverage` also available)        |
| `npm run format`              | Prettier                                                     |
| `npm run generate:data`       | Rebuild `five-letter-words.json` and `turkey-provinces.json` |

Husky runs lint-staged on commit, and lint, stylelint, type check and tests on push. `npm install` sets the hooks up.

## Structure

```
src/
  app/                  Routes (layout, page, games/[slug], not-found)
  components/
    atoms/              No component dependencies (badge, chip, heading, icon, ...)
    molecules/          Compose atoms (button, game-tile, outcome-banner, result-panel)
    organisms/          Larger sections (game-catalog, site-header, choice-race, ...)
    modules/<game>/     One folder per game: <game>.tsx, .module.scss, .logic.ts, .logic.test.ts
    templates/          Page layouts (game-template, page-template)
    utilities/          Non-visual helpers such as game-loader
  libraries/
    constants/          Game list, countries, dictionaries, big JSON data sets
    contexts/           i18n context
    getters/ hooks/ utilities/
  locales/en/           UI strings and per-game content
  styles/               functions, mixins, themes, variables, base
  types/                Shared types (game, i18n)
```

Rules in short: kebab-case files and folders, no barrel `index.ts` (import by full `@/` path), default-exported components with an exported `XProps` interface and `displayName`, SCSS modules with camelCase class names, `rem()` for sizes, no abbreviated names. Shared components carry `.stubs.ts` and `.test.tsx` (with a `vitest-axe` check).

## Offline

`npm run build` also writes `out/service-worker.js` from `scripts/service-worker.js`, with the list of built files. It lets opened games, or all of them, work without internet. There is no worker in development.

## Adding a game

1. Create `src/components/modules/<slug>/` with `<slug>.tsx` (default export, takes `GameProps`), `<slug>.module.scss` and `<slug>.logic.ts` with its test.
2. Register it in `src/libraries/constants/games.ts` and the loader in `src/components/utilities/game-loader/game-loader.tsx`.
3. Add its texts to `src/locales/en/ui.json`. Questions or word lists go in `src/locales/en/content/<slug>.json`, imported by the game itself with `useLocalized`, so that no other page downloads them.
