// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { GAME_PROPS_STUB } from '@/types/game.stubs';

import type { Puzzle } from './shikaku.logic';

import Shikaku from './shikaku';

/** Two rectangles of eight cells: the top two rows and the bottom two rows. */
const PUZZLE: Puzzle = {
  clues: new Map([
    [1, 8],
    [9, 8],
  ]),
  size: 4,
  solution: [
    { height: 2, left: 0, top: 0, width: 4 },
    { height: 2, left: 0, top: 2, width: 4 },
  ],
};

vi.mock('./shikaku.logic', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./shikaku.logic')>()),
  createPuzzle: () => PUZZLE,
}));

afterEach(() => vi.useRealTimers());

const renderGame = (onFinish = vi.fn()) => {
  render(
    <I18nProvider>
      <Shikaku {...GAME_PROPS_STUB} onFinish={onFinish} />
    </I18nProvider>
  );
  return onFinish;
};

const cell = (row: number, column: number) =>
  screen.getByRole('button', { name: new RegExp(`^Row ${row}, column ${column}:`) });

describe('Shikaku', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(
      <I18nProvider>
        <Shikaku {...GAME_PROPS_STUB} />
      </I18nProvider>
    );

    expect(await axe(container)).toHaveNoViolations();
  });

  it('describes a cell with its number', () => {
    renderGame();

    expect(cell(1, 2)).toHaveAccessibleName('Row 1, column 2: number 8, empty');
    expect(cell(1, 1)).toHaveAccessibleName('Row 1, column 1: no number, empty');
  });

  it('draws a rectangle from two taps on opposite corners', () => {
    renderGame();

    fireEvent.click(cell(1, 1));
    expect(cell(1, 1)).toHaveAccessibleName(/first corner chosen/);
    fireEvent.click(cell(2, 4));

    expect(cell(2, 3)).toHaveAccessibleName(/in a rectangle of area 8, matching/);
  });

  it('marks a rectangle that does not match its number, and removes it with a tap', () => {
    renderGame();

    fireEvent.click(cell(1, 1));
    fireEvent.click(cell(1, 4));
    expect(cell(1, 2)).toHaveAccessibleName(/area 4, not matching/);
    fireEvent.click(cell(1, 3));

    expect(cell(1, 2)).toHaveAccessibleName(/empty/);
  });

  it('wins when every cell is in a matching rectangle', () => {
    vi.useFakeTimers();
    const onFinish = renderGame();

    fireEvent.click(cell(1, 1));
    fireEvent.click(cell(2, 4));
    fireEvent.click(cell(3, 1));
    fireEvent.click(cell(4, 4));
    act(() => {
      vi.advanceTimersByTime(2000);
    });

    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ outcome: 'win' }));
  });

  it('draws a rectangle of the solution for a hint', () => {
    renderGame();

    fireEvent.click(screen.getByRole('button', { name: 'Hint' }));

    expect(cell(1, 1)).toHaveAccessibleName(/in a rectangle of area 8/);
  });

  it('offers a grid size setting', () => {
    renderGame();

    expect(screen.getByRole('combobox', { name: 'Grid size' })).toBeInTheDocument();
  });
});
