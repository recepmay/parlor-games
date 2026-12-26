# Component Development

## Context

Components are the unit of reuse. Keeping them small, predictable and tested keeps the games easy to change.

## Decision

Shared components (atoms, molecules, organisms, templates) are **pure and presentational**. They get everything through props, plus translations through `useT()`. Game modules add their own state, but keep their rules in a React-free `<game>.logic.ts`.

## Rules

### Component file

- One default-exported function component per file, with `displayName` set
- The props type is an exported `interface` named `[ComponentName]Props`, declared above the component
- A component without props has no Props interface and no stubs
- Name components and props in full words (see [Naming Conventions](./03-naming-conventions.md))
- Style with a SCSS module and `classnames` (see [Styling Guidelines](./06-styling-guidelines.md))
- Read UI copy with `useT()` from `@/libraries/contexts/i18n-context`. Do not write text literals in JSX (`react/jsx-no-literals`). Strings live in `src/locales/en/`
- Server code reads translations with `getTranslator()` from `@/libraries/getters/get-translator`

```tsx
import classNames from 'classnames';

import styles from './chip.module.scss';

export interface ChipProps {
  children: React.ReactNode;
  isSelected?: boolean;
}

function Chip({ children, isSelected = false }: ChipProps) {
  return (
    <span className={classNames(styles.root, { [styles.selected]: isSelected })}>{children}</span>
  );
}

Chip.displayName = 'Chip';

export default Chip;
```

### Stubs (`[component].stubs.ts`)

Stubs are example props used by the tests. Name them `[COMPONENT]_STUB` and type them with the component's props interface.

```ts
import type { ChipProps } from './chip';

export const CHIP_STUB: ChipProps = { children: 'Capitals' };
```

Game modules all take the same props, so they share `GAME_PROPS_STUB` from `@/types/game.stubs`.

### Tests (`[component].test.tsx`)

- Every shared component and every game module has a test file
- Component tests start with `// @vitest-environment jsdom` (the default environment is `node`)
- Every component test contains an axe check with `vitest-axe`. Add a behaviour check when the component has behaviour
- Components that use `useT()` render inside `I18nProvider`
- Prefer `getByRole` and `getByLabelText` queries. If a role query fails, the component is probably not accessible
- Rules in `<game>.logic.ts` and in `libraries/` get plain unit tests (`.test.ts`)

```tsx
// @vitest-environment jsdom
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import Chip from './chip';
import { CHIP_STUB } from './chip.stubs';

describe('Chip', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(<Chip {...CHIP_STUB} />);

    expect(await axe(container)).toHaveNoViolations();
  });
});
```

### Game modules

- Props are `GameProps` from `@/types/game`. The ones every game uses are `difficulty`, `mode` (`solo`, `cpu`, `local`, `party` or `online`) and `onFinish`
- Messages go in `<StatusLine>`, the score in `<ScoreBoard>` and own settings in `<SettingsSlot>`. The game template puts them in their place
- Call `onFinish` once per match
- Keep rules, scoring and data picking in `<game>.logic.ts`, and test them
- Reuse `ChoiceRace`, `TypedRace` and `RaceFrame` for first-to-answer games instead of building a new shell
- Timers and listeners use the hooks in `@/libraries/hooks/` (`useGameLoop`, `useStopwatch`, `useCountdown`, `useSecondTick`, `useLater`, `useWindowKey`) so they are cleaned up
- A game for two on one device takes the names from `players`, with `useSideNames`. It never writes "Player 1" itself
- A rule that is easier to see than to read gets a small board in `constants/rule-examples.ts`
- Puzzles report with `usePuzzleResult`, other games with `useMatchResult`

### Focus

Do not use `autoFocus` (flagged by `jsx-a11y`). To move focus when an element appears, use `ref={focusOnMount}` from `@/libraries/utilities/browser/focus`.

## Anti-Patterns

- ❌ Reading global state or `window` inside a shared presentational component
- ❌ Fetching data inside a component. Game data is static and lives in `src/libraries/constants/`
- ❌ Deriving values into state. Compute them while rendering
- ❌ An effect that only copies props into state (`react-hooks/set-state-in-effect`)
- ❌ Reading or writing a ref while rendering (`react-hooks/refs`)
- ❌ A component that exists only to move JSX somewhere else

## When to Split a Component

Split when a part has its own responsibility, its own state, or is reused. Do not split only because a file is long. Sub-components used by one parent live in a `components/` folder next to it, and its own hooks in a `hooks/` folder. `game-template/` is the example.

## Consequences

- ✅ Components are easy to test and to reuse
- ✅ Every component is checked for accessibility on every test run
- ⚠️ Each shared component needs a stubs file and a test file
