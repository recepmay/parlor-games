// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { GAME_PROPS_STUB } from '@/types/game.stubs';

import type { Puzzle } from './train-tracks.logic';

import TrainTracks from './train-tracks';

/** The track enters at the top left, runs along the top row and down the last column. */
const PUZZLE: Puzzle = {
  columnClues: [1, 1, 1, 4],
  entryRow: 0,
  exitRow: 3,
  givens: [0, 15],
  rowClues: [4, 1, 1, 1],
  size: 4,
  solution: [0, 1, 2, 3, 7, 11, 15],
};

vi.mock('./train-tracks.logic', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./train-tracks.logic')>()),
  createPuzzle: () => PUZZLE,
}));

afterEach(() => vi.useRealTimers());

const renderGame = (onFinish = vi.fn()) => {
  render(
    <I18nProvider>
      <TrainTracks {...GAME_PROPS_STUB} onFinish={onFinish} />
    </I18nProvider>
  );

  return onFinish;
};

const cell = (row: number, column: number) =>
  screen.getByRole('button', { name: new RegExp(`^Row ${row}, column ${column}[,:]`) });

describe('TrainTracks', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(
      <I18nProvider>
        <TrainTracks {...GAME_PROPS_STUB} />
      </I18nProvider>
    );

    expect(await axe(container)).toHaveNoViolations();
  });

  it('describes the entrance and the exit as fixed track', () => {
    renderGame();

    expect(cell(1, 1)).toHaveAccessibleName('Row 1, column 1, entrance: track, fixed');
    expect(cell(4, 4)).toHaveAccessibleName('Row 4, column 4, exit: track, fixed');
    expect(cell(1, 2)).toHaveAccessibleName('Row 1, column 2: empty');
  });

  it('shows how many squares of track each row and column needs', () => {
    renderGame();

    expect(screen.getByRole('img', { name: 'Row 1: 4 squares of track, 1 so far' })).toBeVisible();
    expect(
      screen.getByRole('img', { name: 'Column 4: 4 squares of track, 1 so far' })
    ).toBeVisible();
  });

  it('cycles a square from empty to track to a cross and back', () => {
    renderGame();

    fireEvent.click(cell(2, 1));
    expect(cell(2, 1)).toHaveAccessibleName('Row 2, column 1: track');
    fireEvent.click(cell(2, 1));
    expect(cell(2, 1)).toHaveAccessibleName('Row 2, column 1: marked, no track');
    fireEvent.click(cell(2, 1));
    expect(cell(2, 1)).toHaveAccessibleName('Row 2, column 1: empty');
  });

  it('does not change a square that starts as track', () => {
    renderGame();

    fireEvent.click(cell(1, 1));

    expect(cell(1, 1)).toHaveAccessibleName(/track, fixed/);
  });

  it('wins when the track runs unbroken from the entrance to the exit', () => {
    vi.useFakeTimers();
    const onFinish = renderGame();

    [cell(1, 2), cell(1, 3), cell(1, 4), cell(2, 4), cell(3, 4)].forEach((square) =>
      fireEvent.click(square)
    );
    act(() => {
      vi.advanceTimersByTime(2000);
    });

    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ outcome: 'win' }));
  });

  it('lays a missing square for a hint', () => {
    renderGame();

    fireEvent.click(screen.getByRole('button', { name: 'Hint' }));

    expect(cell(1, 2)).toHaveAccessibleName('Row 1, column 2: track');
  });

  it('offers a grid size setting', () => {
    renderGame();

    expect(screen.getByRole('radiogroup', { name: 'Grid size' })).toBeInTheDocument();
  });
});
