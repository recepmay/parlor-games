// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { GAME_PROPS_STUB } from '@/types/game.stubs';

import FifteenPuzzle from './fifteen-puzzle';

/** One move from solved: tile 15 sits left of the space. */
const NEARLY_SOLVED = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 0, 15];

vi.mock('./fifteen-puzzle.logic', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./fifteen-puzzle.logic')>()),
  createBoard: () => [...NEARLY_SOLVED],
}));

afterEach(() => vi.useRealTimers());

const renderGame = (onFinish = vi.fn()) => {
  render(
    <I18nProvider>
      <FifteenPuzzle {...GAME_PROPS_STUB} onFinish={onFinish} />
    </I18nProvider>
  );

  return onFinish;
};

describe('15 Puzzle', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(
      <I18nProvider>
        <FifteenPuzzle {...GAME_PROPS_STUB} />
      </I18nProvider>
    );

    expect(await axe(container)).toHaveNoViolations();
  });

  it('ignores tiles that are not next to the space', () => {
    renderGame();

    fireEvent.click(screen.getByRole('button', { name: 'Tile 1' }));

    expect(screen.getByText('Moves').nextSibling?.textContent).toBe('0');
  });

  it('counts a move and reports a win once the last tile is in place', () => {
    vi.useFakeTimers();
    const onFinish = renderGame();

    fireEvent.click(screen.getByRole('button', { name: 'Tile 15' }));
    expect(screen.getByText('Moves').nextSibling?.textContent).toBe('1');
    act(() => {
      vi.advanceTimersByTime(600);
    });

    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ outcome: 'win' }));
  });

  it('moves a tile with the arrow keys', () => {
    vi.useFakeTimers();
    const onFinish = renderGame();

    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    act(() => {
      vi.advanceTimersByTime(600);
    });

    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ outcome: 'win' }));
  });

  it('does nothing for a key that cannot move a tile', () => {
    renderGame();

    fireEvent.keyDown(window, { key: 'ArrowUp' });

    expect(screen.getByText('Moves').nextSibling?.textContent).toBe('0');
  });
});
