// @vitest-environment jsdom
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import * as seededRandom from '@/libraries/utilities/game/seeded-random';
import { GAME_PROPS_STUB } from '@/types/game.stubs';

import ShapeShifter from './shape-shifter';
import {
  createGame,
  PIECE_COUNTS,
  PUZZLES_PER_GAME,
  secondsForPuzzle,
} from './shape-shifter.logic';

const SEED = 777;

beforeEach(() => {
  vi.useFakeTimers();
  window.localStorage.clear();
  vi.spyOn(seededRandom, 'freshSeed').mockReturnValue(SEED);
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const renderGame = (onFinish = vi.fn()) => {
  render(
    <I18nProvider>
      <ShapeShifter {...GAME_PROPS_STUB} difficulty="easy" mode="solo" onFinish={onFinish} />
    </I18nProvider>
  );

  return onFinish;
};

const start = () => fireEvent.click(screen.getByRole('button', { name: 'Start' }));

const advanceSeconds = (seconds: number) =>
  act(() => {
    vi.advanceTimersByTime(seconds * 1000);
  });

const board = () => screen.getByRole('group', { name: 'Puzzle board' });

const cellAt = (column: number, row: number) =>
  within(board()).getByRole('button', {
    name: new RegExp(`^Row ${row + 1}, column ${column + 1},`),
  });

/** The reference game that the component starts with, to know where the solution lies. */
const reference = () => createGame('easy', SEED);

describe('ShapeShifter', () => {
  it('has no accessibility violations', async () => {
    vi.useRealTimers();

    const { container } = render(
      <I18nProvider>
        <ShapeShifter {...GAME_PROPS_STUB} mode="solo" />
      </I18nProvider>
    );

    expect(await axe(container)).toHaveNoViolations();
  });

  it('shows the target cells and one tray button for each piece', () => {
    renderGame();
    start();
    const { puzzle } = reference();

    expect(screen.getAllByRole('button', { name: /^Piece \d, in the tray$/ })).toHaveLength(
      puzzle.pieces.length
    );
    expect(within(board()).getAllByRole('button', { name: /to fill$/ })).toHaveLength(
      puzzle.target.length
    );
  });

  it('places the selected piece on the board when a cell is tapped', () => {
    renderGame();
    start();
    fireEvent.click(screen.getByRole('button', { name: 'Piece 1, in the tray' }));
    expect(screen.getAllByText(/Piece 1 is selected/).length).toBeGreaterThan(0);

    fireEvent.click(cellAt(0, 0));

    expect(screen.getByRole('button', { name: 'Piece 1, on the board' })).toBeTruthy();
    expect(within(board()).getAllByRole('button', { name: /piece 1$/ }).length).toBeGreaterThan(0);
  });

  it('turns the selected piece with the R key and the button', () => {
    renderGame();
    start();
    fireEvent.click(screen.getByRole('button', { name: 'Piece 1, in the tray' }));
    fireEvent.keyDown(window, { key: 'r' });
    expect(screen.getByRole('button', { name: 'Piece 1, on the board' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Turn piece' }));
    expect(screen.getByRole('button', { name: 'Piece 1, on the board' })).toBeTruthy();
  });

  it('moves the selected piece with the arrow keys and puts it back with Delete', () => {
    renderGame();
    start();
    fireEvent.click(screen.getByRole('button', { name: 'Piece 1, in the tray' }));
    fireEvent.click(cellAt(1, 1));

    const before = within(board())
      .getAllByRole('button', { name: /piece 1$/ })
      .map((cell) => cell.getAttribute('aria-label'));

    fireEvent.keyDown(window, { key: 'ArrowRight' });

    const after = within(board())
      .getAllByRole('button', { name: /piece 1$/ })
      .map((cell) => cell.getAttribute('aria-label'));

    expect(after).not.toEqual(before);

    fireEvent.keyDown(window, { key: 'Delete' });
    expect(screen.getByRole('button', { name: 'Piece 1, in the tray' })).toBeTruthy();
  });

  it('solves the puzzle with hints, scores it and offers the next puzzle', () => {
    renderGame();
    start();
    const pieceCount = reference().puzzle.pieces.length;

    for (let hint = 0; hint < pieceCount; hint++) {
      fireEvent.click(screen.getByRole('button', { name: /^Hint/ }));
    }

    expect(screen.getAllByText('Solved!').length).toBeGreaterThan(0);
    expect(screen.queryByRole('button', { name: /^Hint/ })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Next puzzle' }));
    expect(screen.getByText(/Puzzle 2 of 5/)).toBeTruthy();
  });

  it('counts the time down and ends the puzzle when it runs out', () => {
    renderGame();
    start();
    advanceSeconds(secondsForPuzzle('easy', PIECE_COUNTS.easy[0] as number));

    expect(screen.getAllByText('Time is up for this puzzle.').length).toBeGreaterThan(0);
  });

  it('does not start the clock before the start button is pressed', () => {
    renderGame();
    advanceSeconds(600);

    expect(screen.queryByText('Time is up for this puzzle.')).toBeNull();
  });

  it('finishes after the last puzzle and reports a loss when too few were solved', () => {
    const onFinish = renderGame();
    start();

    for (let puzzle = 1; puzzle <= PUZZLES_PER_GAME; puzzle++) {
      advanceSeconds(300);
      fireEvent.click(
        screen.getByRole('button', {
          name: puzzle === PUZZLES_PER_GAME ? 'See result' : 'Next puzzle',
        })
      );
    }

    advanceSeconds(2);

    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish.mock.calls[0]?.[0]).toMatchObject({ outcome: 'lose' });
  });

  it('stops its clock when the game is closed', () => {
    const clearSpy = vi.spyOn(window, 'clearInterval');

    const { unmount } = render(
      <I18nProvider>
        <ShapeShifter {...GAME_PROPS_STUB} mode="solo" />
      </I18nProvider>
    );

    start();
    unmount();

    expect(clearSpy).toHaveBeenCalled();
  });
});
