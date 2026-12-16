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

Follow the rules in `instructions/` (design system, file structure, naming, TypeScript, components, styling, code quality, tech stack, Next.js, accessibility). They describe this single Next.js app as it is. Notable project choices:

- Tests run on Vitest with `vitest-axe`. Component tests start with `// @vitest-environment jsdom`.
- Components read translations through `useT()` from `@/libraries/contexts/i18n-context`.
- Game modules in `src/components/modules/<game>/` share the `GameProps` contract from `@/types/game` and the `GAME_PROPS_STUB` test data.
- Short names allowed: `t`, `x`, `y`, `id`, `to`, `as`, `el`, `_`, `ui`.
- The site is a static export deployed to GitHub Pages, so there are no API routes, middleware or server actions.
