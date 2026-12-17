// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { generateMaze } from '@/components/modules/maze-race/maze-race.logic';
import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { GAME_PROPS_STUB } from '@/types/game.stubs';

import VanishingMaze from './vanishing-maze';
import { routeDirections } from './vanishing-maze.logic';

beforeEach(() => {
  vi.spyOn(Math, 'random').mockReturnValue(0.37);
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) =>
    window.setTimeout(() => callback(performance.now()), 16)
  );
  vi.stubGlobal('cancelAnimationFrame', (id: number) => window.clearTimeout(id));
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const KEY_FOR = {
  east: 'ArrowRight',
  north: 'ArrowUp',
  south: 'ArrowDown',
  west: 'ArrowLeft',
} as const;

const renderGame = (onFinish = vi.fn()) => {
  render(
    <I18nProvider>
      <VanishingMaze {...GAME_PROPS_STUB} difficulty="easy" mode="solo" onFinish={onFinish} />
    </I18nProvider>
  );
  return onFinish;
};

describe('VanishingMaze', () => {
  it('has no accessibility violations', async () => {
    vi.useRealTimers();
    const { container } = render(
      <I18nProvider>
        <VanishingMaze {...GAME_PROPS_STUB} mode="solo" />
      </I18nProvider>
    );

    expect(await axe(container)).toHaveNoViolations();
  });

  it('starts with a preview, with the arrow buttons disabled', () => {
    renderGame();

    expect(screen.getByText(/Memorise the route/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Right' })).toBeDisabled();
    expect(screen.getByLabelText('Maze, 6 by 6 cells')).toBeInTheDocument();
  });

  it('hides the walls when the player is ready, and then allows walking', () => {
    renderGame();
    fireEvent.click(screen.getByRole('button', { name: 'Hide the walls now' }));

    expect(screen.getByText('Find your way to the green exit.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Right' })).toBeEnabled();
  });

  it('ends the preview by itself after the time is up', () => {
    renderGame();
    act(() => {
      vi.advanceTimersByTime(7000);
    });

    expect(screen.getByText('Find your way to the green exit.')).toBeInTheDocument();
  });

  it('counts a bump when walking into a wall, with the keyboard', () => {
    renderGame();
    fireEvent.click(screen.getByRole('button', { name: 'Hide the walls now' }));
    // The top left corner has a border above and to its left.
    fireEvent.keyDown(window, { key: 'ArrowUp' });

    expect(screen.getByText(/Bump! That is 1 so far/)).toBeInTheDocument();
  });

  it('plays all three mazes and reports a win', () => {
    const onFinish = renderGame();
    for (let round = 1; round <= 3; round++) {
      fireEvent.click(screen.getByRole('button', { name: 'Hide the walls now' }));
      // With a constant random number every maze is the same one, so its route is known.
      const maze = generateMaze(6, 6, () => 0.37);
      for (const direction of routeDirections(maze, 0, 35)) {
        fireEvent.keyDown(window, { key: KEY_FOR[direction] });
      }
      expect(screen.getByText(/Out! This maze/)).toBeInTheDocument();
      fireEvent.click(
        screen.getByRole('button', { name: round === 3 ? 'See result' : 'Next maze' })
      );
    }
    act(() => {
      vi.advanceTimersByTime(2000);
    });

    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish.mock.calls[0]?.[0].outcome).toBe('win');
  });
});
