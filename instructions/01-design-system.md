# Design System

## Context

A clear component hierarchy makes components easy to find, reuse and test. Without it, a games app turns into one big folder where nobody knows where a new piece belongs.

## Decision

Components follow an **extended Atomic Design** hierarchy, from the simplest building block to a whole page. The levels live in `src/components/`.

## Component Hierarchy

### 1. Utilities (`components/utilities/`)

Components with no interface of their own. They only decide what to render or when to load it:

- `<GameLoader />` loads the code of a game when the player opens it
- `<OfflineSupport />` starts the offline worker once the page has settled

### 2. Atoms (`components/atoms/`)

The smallest UI elements. They cannot be split up any further:

- `<Badge />`, `<Chip />`, `<Heading />`, `<Icon />`, `<Keycap />`, `<Text />`
- `<ScoreBoard />`, `<SegmentedControl />`, `<SettingsSlot />`, `<StatusLine />`, `<TimerBar />`

**Characteristics:**

- Do not use other components, apart from other atoms
- Generic and reusable
- Presentation only, no game rules

```tsx
// ✅ Good: an atom
import classNames from 'classnames';

import styles from './badge.module.scss';

export interface BadgeProps {
  children: React.ReactNode;
  tone?: 'brain' | 'word';
}

function Badge({ children, tone = 'brain' }: BadgeProps) {
  return <span className={classNames(styles.root, styles[tone])}>{children}</span>;
}

Badge.displayName = 'Badge';

export default Badge;
```

### 3. Molecules (`components/molecules/`)

Small combinations of atoms with limited behaviour:

- `<Button />`, `<ButtonLink />`, `<GameTile />`, `<GridSizePicker />`, `<PlayingCard />`, `<ResultPanel />`

**Characteristics:**

- Composed of atoms
- Still generic and reusable
- May contain simple interactions

### 4. Organisms (`components/organisms/`)

Larger sections built from molecules and atoms:

- `<ChoiceRace />`, `<TypedRace />`, `<RaceFrame />` (the shared shell of every first-to-answer game)
- `<GameCatalog />`, `<GameSettings />`, `<PinMap />`, `<RoomLobby />`, `<SiteHeader />`

**Characteristics:**

- Represent a distinct section of the interface
- May contain state and behaviour that belongs to that section

### 5. Modules (`components/modules/`)

One folder per game, `components/modules/<game>/`. A module is a complete game that can be played from start to finish.

- Receives the shared `GameProps` (`difficulty`, `mode`, `onFinish`, `players`, `seed`, ...) from `@/types/game`
- Reports the end of a match with `onFinish({ outcome, summary })`
- Keeps the rules of the game in `<game>.logic.ts`, free of React, so they can be unit-tested
- Reuses organisms such as `ChoiceRace`, `TypedRace` and `RaceFrame` instead of rebuilding them
- Never uses another game. What two games share moves to `src/libraries/` or to a shared component

### 6. Templates (`components/templates/`)

Page-level layouts that place the content without knowing what it is:

- `<GameTemplate />` is the frame around every game: title, settings, stage, result and rules. Its parts are in its own `components/` and `hooks/` folders
- `<PageTemplate />` is the shared page width and spacing

### 7. Pages (`src/app/`)

Routes. A page picks a template and gives it the real content. See [Next.js Specific Guidelines](./09-nextjs-specific.md).

## Component Directory Structure

```txt
components/
├── atoms/
│   └── badge/
│       ├── badge.module.scss
│       ├── badge.stubs.ts
│       ├── badge.test.tsx
│       └── badge.tsx
│
├── molecules/
├── organisms/
│   └── race-frame/
│       ├── race-frame.module.scss
│       ├── race-frame.stubs.ts
│       ├── race-frame.test.tsx
│       └── race-frame.tsx
│
├── modules/
│   └── capitals/
│       ├── capitals.logic.test.ts
│       ├── capitals.logic.ts
│       ├── capitals.test.tsx
│       └── capitals.tsx
│
├── templates/
└── utilities/
```

## Who May Use Whom

A level uses only itself and the levels before it: atoms → molecules → utilities → organisms → templates → pages. Games may use everything up to organisms. `src/libraries/` uses no component at all, and `src/types/` uses neither. `no-restricted-imports` in `eslint.config.mjs` checks this.

## Consequences

**Positive:**

- Easy to find a component, and to decide where a new one goes
- A shared vocabulary for the team
- Games stay small because they reuse organisms

**Negative:**

- Needs discipline to put a component at the right level
- The line between two levels is sometimes unclear. Pick the lower level when in doubt.
