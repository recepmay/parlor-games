# Parlor

26 pocket games for two players or against the computer. Built with Next.js 16, React 19 and TypeScript. The conventions come from `instructions/`.

## Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` / `npm start` | Production build and server |
| `npm run lint` | ESLint (Next, TypeScript, Perfectionist natural sorting) |
| `npm run stylelint` | Stylelint for SCSS |
| `npm run check-types` | `tsc --noEmit` |
| `npm test` | Vitest (`test:watch`, `test:coverage` also available) |
| `npm run format` | Prettier |
| `npm run generate:data` | Rebuild `five-letter-words.json` and `turkey-provinces.json` |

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

## Adding a game

1. Create `src/components/modules/<slug>/` with `<slug>.tsx` (default export, takes `GameProps`), `<slug>.module.scss` and `<slug>.logic.ts` with its test.
2. Register it in `src/libraries/constants/games.ts` and the loader in `src/components/utilities/game-loader/game-loader.tsx`.
3. Add its strings under `src/locales/en/content/`.
