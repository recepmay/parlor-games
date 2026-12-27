// @vitest-environment jsdom
import { act, fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { randomFromSeed } from '@/libraries/utilities/game/seeded-random';
import { sitAt } from '@/libraries/utilities/testing/game-table';

import Minesweeper from './minesweeper';
import { type Field, placeMines, revealAround, SETUPS } from './minesweeper.logic';

afterEach(() => vi.restoreAllMocks());

const cellAt = (row: number, column: number) =>
  screen.getByRole('button', { name: new RegExp(`^Row ${row + 1}, column ${column + 1},`) });

/** Opens the first cell of a field whose mines are known. */
function openFirst(): Field {
  const deal = () => vi.mocked(Math.random).mockImplementation(randomFromSeed(3));
  deal();
  const field = placeMines(SETUPS.easy, 0, 0);
  deal();
  fireEvent.click(cellAt(0, 0));

  return field;
}

const placesOf = (field: Field, isMine: boolean) =>
  field.flatMap((cells, row) =>
    cells.flatMap((cell, column) => (cell.mine === isMine ? [{ column, row }] : []))
  );

describe('a match of Minesweeper', () => {
  it('is won by opening everything but the mines', () => {
    const onFinish = sitAt(Minesweeper);
    for (const { column, row } of placesOf(openFirst(), false))
      fireEvent.click(cellAt(row, column));
    expect(onFinish).toHaveBeenCalledExactlyOnceWith({
      outcome: 'win',
      seconds: 0,
      summary: 'You cleared the field in 0:00.',
    });
  });

  it('is lost by opening a mine, which shows all of them', () => {
    const onFinish = sitAt(Minesweeper);
    const [mine] = placesOf(openFirst(), true);
    if (mine) fireEvent.click(cellAt(mine.row, mine.column));
    expect(onFinish).toHaveBeenCalledWith({ outcome: 'lose', summary: 'You opened a mine.' });
    expect(screen.getAllByText('✹')).toHaveLength(SETUPS.easy.mines);
  });

  it('protects a cell with a flag, by right click and in flag mode', () => {
    const onFinish = sitAt(Minesweeper);
    const [mine] = placesOf(openFirst(), true);
    const cell = cellAt(mine?.row ?? 0, mine?.column ?? 0);
    fireEvent.contextMenu(cell);
    expect(cell).toHaveTextContent('⚑');
    fireEvent.click(cell);
    expect(cell).toHaveTextContent('');
    fireEvent.click(screen.getByRole('checkbox', { name: 'Flag mode' }));
    fireEvent.click(cell);
    expect(cell).toHaveTextContent('⚑');
    expect(onFinish).not.toHaveBeenCalled();
  });

  it('says what is in each square', () => {
    sitAt(Minesweeper);
    const field = openFirst();
    const [mine] = placesOf(field, true);
    const cell = cellAt(mine?.row ?? 0, mine?.column ?? 0);
    expect(cell).toHaveAccessibleName(/, closed$/);
    fireEvent.keyDown(cell, { key: 'f' });
    expect(cell).toHaveAccessibleName(/, flag$/);
    expect(cellAt(0, 0)).toHaveAccessibleName(/, open$/);
    expect(screen.getAllByRole('button', { name: /, 1 mine near$/ }).length).toBeGreaterThan(0);
  });

  it('flags a square that is held with a finger, and does not open it', () => {
    vi.useFakeTimers();
    const onFinish = sitAt(Minesweeper);
    const [mine] = placesOf(openFirst(), true);
    const cell = cellAt(mine?.row ?? 0, mine?.column ?? 0);
    fireEvent.pointerDown(cell, { pointerType: 'touch' });
    act(() => void vi.advanceTimersByTime(600));
    fireEvent.pointerUp(cell, { pointerType: 'touch' });
    fireEvent.click(cell);
    expect(cell).toHaveTextContent('⚑');
    expect(onFinish).not.toHaveBeenCalled();
    vi.useRealTimers();
  });
});

/** A row of one mine and what is around it: `M 1 0` on two lines, with the number open. */
const smallField = (flags: number[]): Field => {
  const bare = [
    { adjacent: 1, flagged: false, mine: true, revealed: false },
    { adjacent: 1, flagged: false, mine: false, revealed: true },
    { adjacent: 0, flagged: false, mine: false, revealed: false },
    { adjacent: 0, flagged: false, mine: false, revealed: false },
  ];

  return [bare.map((cell, column) => ({ ...cell, flagged: flags.includes(column) }))];
};

describe('opening around a number', () => {
  it('opens the rest when the number has its flags', () => {
    const [cells] = revealAround(smallField([0]), 0, 1);
    expect(cells?.map(({ revealed }) => revealed)).toEqual([false, true, true, true]);
  });

  it('does nothing with too few or too many flags, or on a closed square', () => {
    for (const field of [smallField([]), smallField([0, 2])])
      expect(revealAround(field, 0, 1)).toBe(field);
    const field = smallField([0]);
    expect(revealAround(field, 0, 3)).toBe(field);
  });

  it('hits the mine when the flag is wrong', () => {
    const [cells] = revealAround(smallField([2]), 0, 1);
    expect(cells?.[0]?.revealed).toBe(true);
  });
});
