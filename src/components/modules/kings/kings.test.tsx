// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { GAME_PROPS_STUB } from '@/types/game.stubs';

import type { Puzzle } from './kings.logic';

import Kings from './kings';

/** Each row is its own region, and the kings sit in columns 2, 4, 1 and 3. */
const PUZZLE: Puzzle = {
  regions: [0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3],
  size: 4,
  solution: [1, 3, 0, 2],
};

vi.mock('./kings.logic', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./kings.logic')>()),
  createPuzzle: () => PUZZLE,
}));

afterEach(() => vi.useRealTimers());

const renderGame = (onFinish = vi.fn()) => {
  render(
    <I18nProvider>
      <Kings {...GAME_PROPS_STUB} onFinish={onFinish} />
    </I18nProvider>
  );

  return onFinish;
};

const cell = (row: number, column: number) =>
  screen.getByRole('button', { name: new RegExp(`^Row ${row}, column ${column},`) });

const placeKing = (row: number, column: number) => {
  fireEvent.click(cell(row, column));
  fireEvent.click(cell(row, column));
};

describe('Kings', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(
      <I18nProvider>
        <Kings {...GAME_PROPS_STUB} />
      </I18nProvider>
    );

    expect(await axe(container)).toHaveNoViolations();
  });

  it('cycles a cell from a dot to a king and back to empty', () => {
    renderGame();

    expect(cell(1, 1)).toHaveAccessibleName('Row 1, column 1, region 1: empty');
    fireEvent.click(cell(1, 1));
    expect(cell(1, 1)).toHaveAccessibleName(/marked, no king/);
    fireEvent.click(cell(1, 1));
    expect(cell(1, 1)).toHaveAccessibleName(/: king$/);
    fireEvent.click(cell(1, 1));
    expect(cell(1, 1)).toHaveAccessibleName(/: empty$/);
  });

  it('warns when two kings share a column', () => {
    renderGame();

    placeKing(1, 2);
    placeKing(3, 2);

    expect(screen.getByText(/share a row, column or colour/)).toBeInTheDocument();
  });

  it('wins when every king is placed without a conflict', () => {
    vi.useFakeTimers();
    const onFinish = renderGame();

    placeKing(1, 2);
    placeKing(2, 4);
    placeKing(3, 1);
    placeKing(4, 3);
    act(() => {
      vi.advanceTimersByTime(2000);
    });

    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ outcome: 'win' }));
  });

  it('places a king from the solution for a hint', () => {
    renderGame();

    fireEvent.click(screen.getByRole('button', { name: 'Hint' }));

    expect(cell(1, 2)).toHaveAccessibleName(/: king$/);
  });

  it('offers a grid size setting', () => {
    renderGame();

    expect(screen.getByRole('radiogroup', { name: 'Grid size' })).toBeInTheDocument();
  });
});
