# File Structure

## Context

Knowing where to put things, and where to find them, keeps the project maintainable as it grows.

**Note:** For the Next.js routes, see [Next.js Specific Guidelines](./09-nextjs-specific.md).

## Decision

Parlor is a single Next.js app. All source code lives in `src/`, and `@/` is the alias for `src/`.

### Root Directory

```txt
/
├── .github/workflows/   # Deployment to GitHub Pages and quality checks
├── .husky/              # Git hooks
├── .vscode/             # Editor settings
├── instructions/        # These guidelines
├── public/              # Static files, only when needed
├── scripts/             # Scripts that generate data files
├── src/                 # Application source
├── eslint.config.mjs
├── next.config.ts
├── package.json
├── stylelint.config.mjs
├── tsconfig.json
└── vitest.config.mts
```

### Source Directory

```txt
src/
├── app/                 # Routes: layout, pages and not-found
├── components/          # See the Design System guidelines
│   ├── atoms/
│   ├── modules/         # One folder per game
│   ├── molecules/
│   ├── organisms/
│   ├── templates/
│   └── utilities/
│
├── libraries/           # Code that is not a component
│   ├── constants/       # Game data and lists
│   ├── contexts/        # React context providers
│   ├── getters/         # Functions that look something up
│   ├── hooks/           # React hooks
│   └── utilities/       # Pure helper functions
│
├── locales/             # Translations, one folder per language
├── styles/              # Global styling
│   ├── functions/       # SCSS functions
│   ├── mixins/          # SCSS mixins
│   ├── themes/          # CSS variables (tokens and semantic roles)
│   └── variables/       # SCSS variables
│
└── types/               # Types shared by several modules
```

### Component File Structure

```txt
[component-name]/
├── components/                 # Optional sub-components
│   └── [sub-component-name].tsx
│
├── [component-name].module.scss
├── [component-name].stubs.ts   # Example props for the tests
├── [component-name].test.tsx   # Component tests
└── [component-name].tsx        # The component
```

Game modules add `[game].logic.ts` and `[game].logic.test.ts` for the rules of the game. Other categorisation suffixes in use: `[game].geo.ts` (map data) and `[game].image.ts` (picture loading).

### Library File Structure

```txt
libraries/
├── constants/
│   └── games.ts
│
├── getters/
│   └── get-translator.ts
│
├── hooks/
│   └── use-race.ts
│
└── utilities/
    ├── geo.test.ts
    └── geo.ts
```

Each file has a matching `.test.ts` when it contains logic.

## Critical Rules

### ❌ Do NOT Create Barrel Exports

**Never** create `index.ts` files in component directories. They flood file search and reduce code discoverability.

```txt
❌ Bad:
button/
├── index.ts          # Don't create this!
└── button.tsx

✅ Good:
button/
└── button.tsx
```

### ✅ Import Components Directly

Always import from the full file path:

```tsx
// ✅ Good: Direct imports
import Button from '@/components/molecules/button/button';
import GameTile from '@/components/molecules/game-tile/game-tile';

// ❌ Bad: Directory imports via barrel exports
import Button from '@/components/molecules/button';
```

## File Categorization

Files can have a categorization suffix with a preceding dot (`.`):

```txt
✅ Examples:
component-name.tsx
component-name.module.scss       # Styles
component-name.stubs.ts          # Example props for tests
component-name.test.tsx          # Tests
game-name.logic.ts               # Rules without React
```

## Consequences

**Positive:**

- Clear place for every kind of file
- Consistent structure across the codebase
- Direct imports improve code searchability

**Negative:**

- Requires learning the directory structure
- Import paths can be longer
