// @vitest-environment jsdom
import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { randomFromSeed } from '@/libraries/utilities/game/seeded-random';
import { sitAt } from '@/libraries/utilities/testing/game-table';

import Minesweeper from './minesweeper';
import { type Field, placeMines, SETUPS } from './minesweeper.logic';

afterEach(() => vi.restoreAllMocks());

const cellAt = (row: number, column: number) =>
  screen.getByRole('button', { name: `Row ${row + 1}, column ${column + 1}` });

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
    expect(onFinish).toHaveBeenCalledWith({ outcome: 'win', summary: 'You cleared the field.' });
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
});
