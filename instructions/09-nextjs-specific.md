# Next.js Specific Guidelines

Parlor runs **Next.js 16** with the App Router, exported as a static site. Read the guides in `node_modules/next/dist/docs/` before using an API you are unsure about, because this version has breaking changes (see `AGENTS.md`).

## Routes

```txt
src/app/
├── games/[slug]/    # One page per game
├── layout.tsx       # Root layout: fonts, global styles, providers, site metadata
├── not-found.tsx    # 404 page
├── page.module.scss
└── page.tsx         # Home page with the game catalog
```

The game list comes from `GAMES` in `@/libraries/constants/games`. Adding a game means adding its module, its entry in `GAMES`, its strings in `src/locales/en/`, and its loader entry. The page for it is built from `games/[slug]`.

## Rules

- Server Components by default. Add `'use client'` only for state, effects, event handlers or browser APIs
- Route `params` is a Promise: `const { slug } = await params`
- Dynamic routes export `generateStaticParams` so that every game is built at build time
- Set metadata with `generateMetadata` or `export const metadata`. Titles and descriptions come from the translator
- The game is loaded on the client with `GameLoader` (`next/dynamic`), so the home page does not ship every game
- Load fonts with `@fontsource-variable` imports in the root layout
- Only `NEXT_PUBLIC_*` environment variables reach the browser. Never put secrets in them
- Do not add API routes, middleware or server actions. They do not work in a static export
- Wrap client components that call `useT()` in `I18nProvider` (the root layout does this for the app)

## Hydration

Do not read `window`, `localStorage` or `Math.random()` while rendering. Server and browser output must match. Read browser values in effects or event handlers, or use `useRecord`. Seed random choices after mount.

## Base Path

The site is served from `/parlor-games` on GitHub Pages. `NEXT_PUBLIC_BASE_PATH` sets `basePath`. Use `next/link` for navigation so the base path is added automatically.

## Commands

See [Tech Stack](./08-tech-stack.md). Run `npm run build` to check that the static export still works after route or config changes.
