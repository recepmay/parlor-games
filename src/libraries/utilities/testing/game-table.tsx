import { act, fireEvent, render, screen } from '@testing-library/react';
import { type ComponentType, StrictMode } from 'react';
import { type Mock, vi } from 'vitest';

import type { GameProps, GameResult, Level } from '@/types/game';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { randomFromSeed } from '@/libraries/utilities/game/seeded-random';
import { GAME_PROPS_STUB, LOCAL_GAME_PROPS_STUB } from '@/types/game.stubs';

type Choices = Omit<Partial<GameProps>, 'difficulty'> & {
  difficulty?: Level;
  /** The time between two pictures. A long match needs far less work on a slower screen. */
  frameMilliseconds?: number;
  seed?: number;
};

/** Any game, also one with five levels. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- the props differ only in the level
type Game = ComponentType<any>;

type Name = RegExp | string;

/** A 2D context that accepts every call and draws nothing, for the games on a canvas. */
const blankContext = (): CanvasRenderingContext2D =>
  new Proxy({} as CanvasRenderingContext2D, {
    get: (values, name) =>
      name in values
        ? Reflect.get(values, name)
        : () => ({ addColorStop: () => undefined, width: 10 }),
  });

/**
 * Opens a game in a test, with a clock that stands still and dice that always fall the same way.
 * Returns the function that the game calls with the result.
 */
export function sitAt(
  Game: Game,
  { frameMilliseconds, seed = 1, ...choices }: Choices = {}
): Mock<(result: GameResult) => void> {
  vi.useFakeTimers();
  if (frameMilliseconds) slowDownScreen(frameMilliseconds);
  vi.spyOn(Math, 'random').mockImplementation(randomFromSeed(seed));

  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
    blankContext as unknown as HTMLCanvasElement['getContext']
  );

  const onFinish = vi.fn<(result: GameResult) => void>();

  render(
    <StrictMode>
      <I18nProvider>
        <Game
          {...(choices.mode === 'local' ? LOCAL_GAME_PROPS_STUB : GAME_PROPS_STUB)}
          {...choices}
          onFinish={onFinish}
        />
      </I18nProvider>
    </StrictMode>
  );

  return onFinish;
}

/** A screen that shows a new picture less often than a real one. */
function slowDownScreen(frameMilliseconds: number) {
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((showFrame) =>
    window.setTimeout(() => showFrame(performance.now()), frameMilliseconds)
  );

  vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((id) => window.clearTimeout(id));
}

/** A little more than one frame: React shows the last one before the next one is worked out. */
const SLICE_MILLISECONDS = 20;

/** Lets time pass, and the game do what it does in that time. */
export function wait(milliseconds: number) {
  for (let passed = 0; passed < milliseconds; passed += SLICE_MILLISECONDS) {
    act(() => {
      vi.advanceTimersByTime(Math.min(SLICE_MILLISECONDS, milliseconds - passed));
    });
  }
}

export const press = (name: Name) => fireEvent.click(screen.getByRole('button', { name }));

/** Presses the button when it is there. Tells whether it was. */
export function pressIfShown(name: Name): boolean {
  const button = screen.queryAllByRole('button', { name }).find((element) => !isDisabled(element));
  if (button) fireEvent.click(button);

  return button !== undefined;
}

const isDisabled = (element: HTMLElement) =>
  element.hasAttribute('disabled') || element.getAttribute('aria-disabled') === 'true';

export const pressKey = (key: string, code = key === ' ' ? 'Space' : key) => {
  const target = document.activeElement ?? document.body;
  fireEvent.keyDown(target, { code, key });
  fireEvent.keyUp(target, { code, key });
};

/** Does the same thing again until the game reports how it ended. */
export function playOn(
  onFinish: Mock<(result: GameResult) => void>,
  takeTurn: (turn: number) => void,
  { pace = 500, turns = 300 }: { pace?: number; turns?: number } = {}
): GameResult {
  for (let turn = 0; turn < turns && onFinish.mock.calls.length === 0; turn++) {
    takeTurn(turn);
    wait(pace);
  }

  const [result] = onFinish.mock.calls[0] ?? [];
  if (!result) throw new Error(`The game was not over after ${turns} turns`);

  return result;
}
