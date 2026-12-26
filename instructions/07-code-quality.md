# Code Quality

## Context

Automated checks keep the code consistent and catch mistakes before they reach `main`.

## Decision

ESLint, Stylelint, Prettier and the TypeScript compiler run locally through git hooks and again in GitHub Actions.

## Tools

| Tool       | Config                 | Command                 | What it checks                                           |
| ---------- | ---------------------- | ----------------------- | -------------------------------------------------------- |
| ESLint     | `eslint.config.mjs`    | `npm run lint`          | TypeScript, React, hooks, a11y, sorting                  |
| Stylelint  | `stylelint.config.mjs` | `npm run stylelint`     | SCSS                                                     |
| TypeScript | `tsconfig.json`        | `npm run check-types`   | Types (strict)                                           |
| Vitest     | `vitest.config.mts`    | `npm run test`          | Unit and component tests                                 |
| Vitest     | `vitest.config.mts`    | `npm run test:coverage` | How much of the code the tests cover, with a lower limit |
| Playwright | `playwright.config.ts` | `npm run test:e2e`      | The finished site in a real browser                      |
| Prettier   | `.prettierrc`          | `npm run format`        | Formatting                                               |

### ESLint rules that shape the code

- `id-length` (minimum 3). Allowed short names: `_`, `as`, `el`, `id`, `t`, `to`, `ui`, `x`, `y`
- `perfectionist`: natural sorting of imports, object keys, JSX props, union types and module members. `eslint --fix` sorts them for you
- `react/jsx-no-literals`: UI text comes from `src/locales`
- `react/jsx-newline`: an empty line between neighbouring JSX elements
- `padding-line-between-statements`: an empty line around blocks and around everything that takes more than one line, and before a `return`
- `no-restricted-imports`: which folder may use which, see [Design System](./01-design-system.md)
- `@typescript-eslint/consistent-type-definitions`: use `interface` for object shapes
- `react-hooks` rules for React 19, including `set-state-in-effect` and `refs`
- `jsx-a11y` strict preset on all `.tsx` files (see [Accessibility](./10-accessibility.md))

Fix a rule violation instead of disabling the rule. When a disable is justified (for example a custom widget), put it on the narrowest line and say why after `--`: `// eslint-disable-next-line <rule> -- <reason>`.

### Comments

- A comment says **why**, or what cannot be seen in the code. The names say what it does
- `/** ... */` above anything that is exported and not obvious, and above props that need a word. `//` inside a function
- Plain, whole sentences. No history of changes, no commented-out code

### Tests

- `[name].logic.test.ts`: the rules, without a browser
- `[name].test.tsx`: what a component shows and does, and its accessibility
- `[game].play.test.tsx`: a whole match in the component, to a win and to a loss. Use `sitAt`, `playOn`, `press` and `wait` from `@/libraries/utilities/testing/game-table`: the clock stands still and the dice always fall the same way
- `e2e/`: the finished site in Chrome, on a desktop and on a phone. `e2e/players/` says who plays which game, and a game without a player does not compile. A player that knows the answers has `plays: 'to win'`, and then the game has to be won
- Fix the cause of a test that fails now and then. Do not add a longer wait

### TypeScript

Strict mode with `noUncheckedIndexedAccess`, `noImplicitOverride` and `forceConsistentCasingInFileNames`. See [TypeScript Guidelines](./04-typescript-guidelines.md).

## Git Hooks (Husky)

- **pre-commit:** `lint-staged` formats and lints the staged files
- **pre-push:** `npm run lint`, `npm run stylelint`, `npm run check-types`, `npm run test`

Fix the cause when a hook fails. Do not bypass hooks with `--no-verify`.

## Continuous Integration

- `.github/workflows/quality.yml` runs lint, stylelint, type check, tests and the end-to-end tests on every push and pull request
- `.github/workflows/deploy.yml` builds the static site and publishes it to GitHub Pages on every push to `main`

A change is done when these pass: `npm run lint`, `npm run stylelint`, `npm run check-types`, `npm run test`, and `npm run build` followed by `npm run test:e2e` for changes that a visitor can notice.

## Consequences

- ✅ Style and mistakes are caught before review
- ✅ The same checks run locally and in CI
- ⚠️ The pre-push hook takes a little while because it runs the full test suite
