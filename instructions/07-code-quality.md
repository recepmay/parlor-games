# Code Quality

## Context

Automated checks keep the code consistent and catch mistakes before they reach `main`.

## Decision

ESLint, Stylelint, Prettier and the TypeScript compiler run locally through git hooks and again in GitHub Actions.

## Tools

| Tool       | Config                | Command                | What it checks                          |
| ---------- | --------------------- | ---------------------- | --------------------------------------- |
| ESLint     | `eslint.config.mjs`   | `npm run lint`         | TypeScript, React, hooks, a11y, sorting |
| Stylelint  | `stylelint.config.mjs`| `npm run stylelint`    | SCSS                                    |
| TypeScript | `tsconfig.json`       | `npm run check-types`  | Types (strict)                          |
| Vitest     | `vitest.config.mts`   | `npm run test`         | Unit and component tests                |
| Prettier   | package defaults      | `npm run format`       | Formatting                              |

### ESLint rules that shape the code

- `id-length` (minimum 3). Allowed short names: `_`, `as`, `el`, `id`, `t`, `to`, `ui`, `x`, `y`
- `perfectionist`: natural sorting of imports, object keys, JSX props, union types and module members. `eslint --fix` sorts them for you
- `react/jsx-no-literals`: UI text comes from `src/locales`
- `@typescript-eslint/consistent-type-definitions`: use `interface` for object shapes
- `react-hooks` rules for React 19, including `set-state-in-effect` and `refs`
- `jsx-a11y` strict preset on all `.tsx` files (see [Accessibility](./10-accessibility.md))

Fix a rule violation instead of disabling the rule. When a disable is justified (for example a custom widget), put it on the narrowest line and add a comment that says why.

### TypeScript

Strict mode with `noUncheckedIndexedAccess`, `noImplicitOverride` and `forceConsistentCasingInFileNames`. See [TypeScript Guidelines](./04-typescript-guidelines.md).

## Git Hooks (Husky)

- **pre-commit:** `lint-staged` formats and lints the staged files
- **pre-push:** `npm run lint`, `npm run stylelint`, `npm run check-types`, `npm run test`

Fix the cause when a hook fails. Do not bypass hooks with `--no-verify`.

## Continuous Integration

- `.github/workflows/quality.yml` runs lint, stylelint, type check and tests on every push and pull request
- `.github/workflows/deploy.yml` builds the static site and publishes it to GitHub Pages on every push to `main`

A change is done when these pass: `npm run lint`, `npm run stylelint`, `npm run check-types`, `npm run test`, and `npm run build` for changes that touch routing or config.

## Consequences

- ✅ Style and mistakes are caught before review
- ✅ The same checks run locally and in CI
- ⚠️ The pre-push hook takes a little while because it runs the full test suite
