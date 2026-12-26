# File Structure

## Context

Knowing where to put things, and where to find them, keeps the project maintainable as it grows.

**Note:** For the Next.js routes, see [Next.js Specific Guidelines](./09-nextjs-specific.md).

## Decision

Bentolino is a single Next.js app. All source code lives in `src/`, and `@/` is the alias for `src/`.

### Root Directory

```txt
/
├── .github/workflows/   # Deployment to GitHub Pages and quality checks
├── .husky/              # Git hooks
├── .vscode/             # Editor settings
├── docs/images/         # Pictures in the README
├── instructions/        # These guidelines
├── public/              # Icons and screenshots of the installed app
├── scripts/             # Data files, share pictures, the offline worker and the check of the build
├── src/                 # Application source
├── supabase/            # Accounts: tables, access rules, email templates and how to set them up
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
├── app/                 # Routes: layout and pages
├── components/          # See the Design System guidelines
│   ├── atoms/
│   ├── modules/         # One folder per game
│   ├── molecules/
│   ├── organisms/
│   ├── templates/
│   └── utilities/
│
├── libraries/           # Code that is not a component
│   ├── constants/       # The lists of games, icons and levels, and game-data/
│   ├── contexts/        # React context providers
│   ├── getters/         # Functions that look something up
│   ├── hooks/           # React hooks, grouped by subject
│   └── utilities/       # Plain functions, grouped by subject
│
├── locales/             # Translations, one folder per language
├── styles/              # Global styling
│   ├── functions/       # SCSS functions
│   ├── mixins/          # SCSS mixins
│   ├── themes/          # CSS variables: tokens, semantic roles and palettes/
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

Game modules add `[game].logic.ts` and `[game].logic.test.ts` for the rules of the game, and `[game].play.test.tsx` for whole matches. A bigger game splits its rules by subject, always as `[game].[subject].ts`: `sea-battle.cpu.ts`, `symbol-snap.deck.ts`, `tight-harbour.levels.ts`, `landmark-pin.image.ts`. Its sub-components go in `components/`, never next to the game itself.

### Library File Structure

Hooks and utilities use the same groups, so that a hook and the functions it needs are easy to find together.

```txt
libraries/
├── constants/
│   ├── game-data/       # Countries, landmarks, brands, word lists
│   ├── games.ts
│   ├── icons.ts
│   └── level-games.ts
│
├── contexts/
├── getters/
│
├── hooks/
│   ├── account/         # Who is signed in, and requests to the account service
│   ├── browser/         # Storage, keyboard, focus, screen
│   ├── game/            # Clocks, turns, runs, results
│   ├── online/          # Rooms and online turns
│   └── progress/        # Records, points, stars, friends, daily games
│
└── utilities/
    ├── account/         # Signing in, profile, photo, and results that follow a person
    ├── browser/         # Storage, themes, sound, canvas, notifications, offline
    ├── catalog/         # Search, filters, order and search-engine data of the games
    ├── data/            # Checks for data from outside
    ├── game/            # Rules that several games share: maze, cards, grid, random
    ├── online/          # Messages, rooms, matchmaking
    ├── progress/        # Points, scorecards, achievements, stars, daily games
    └── text/            # Comparing and translating text
```

Each file has a matching `.test.ts` when it contains logic. Look here before writing a helper: `cellAt`, `neighboursOf`, `clamp`, `opponentOf`, `pickFrom`, `compareScores`, `leadOf`, `formatClock` and `moveInRadioGroup` already exist, and so do the hooks `useStopwatch`, `useCountdown` and `useSecondTick`.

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

Files of the same component or game use a relative path (`./kings.logic`, `../symbol-snap.deck`). Everything else uses `@/`.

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
