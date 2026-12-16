<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Project conventions

Follow the rules in `instructions/` (file structure, naming, TypeScript, components, styling, code quality, accessibility). This is a single Next.js app, so the monorepo, Storybook, Chromatic, Playwright, CMS and TanStack Query parts do not apply. Differences from the instructions:

- Tests run on Vitest with `vitest-axe` instead of Jest with `jest-axe`.
- Components read translations through `useT()` from `@/libraries/contexts/i18n-context`.
- Game modules in `src/components/modules/<game>/` share the `GameProps` contract from `@/types/game`.
- Short names allowed: `t`, `x`, `y`, `id`, `to`, `as`, `el`, `_`, `ui`.
