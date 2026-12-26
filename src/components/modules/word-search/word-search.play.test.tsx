// @vitest-environment jsdom
import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { playOn, sitAt, wait } from '@/libraries/utilities/testing/game-table';

import WordSearch from './word-search';

beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

interface Spot {
  column: number;
  row: number;
}

/** Finds a word in the grid that is shown, in any of the eight directions. */
function findWord(word: string): { end: Spot; start: Spot } {
  const cells = screen.getAllByRole('gridcell', { name: /^\w, row \d+, column \d+/ });
  const size = Math.sqrt(cells.length);

  const letter = (row: number, column: number) =>
    row < 0 || column < 0 || row >= size || column >= size
      ? ''
      : (cells[row * size + column]?.textContent ?? '').toLowerCase();

  for (let row = 0; row < size; row++) {
    for (let column = 0; column < size; column++) {
      for (const down of [-1, 0, 1]) {
        for (const right of [-1, 0, 1]) {
          const read = [...word]
            .map((_, step) => letter(row + down * step, column + right * step))
            .join('');

          const last = word.length - 1;
          if (read === word.toLowerCase())
            return {
              end: { column: column + right * last, row: row + down * last },
              start: { column, row },
            };
        }
      }
    }
  }

  throw new Error(`${word} is not in the grid`);
}

const words = () =>
  within(screen.getByRole('list', { name: 'Words to find' }))
    .getAllByRole('listitem')
    .map((item) => (item.textContent ?? '').trim());

function walkTo({ column, row }: Spot) {
  const moveOne = (key: string) => fireEvent.keyDown(document.activeElement as Element, { key });
  for (let step = 0; step < 10; step++) moveOne('ArrowUp');
  for (let step = 0; step < 10; step++) moveOne('ArrowLeft');
  for (let step = 0; step < row; step++) moveOne('ArrowDown');
  for (let step = 0; step < column; step++) moveOne('ArrowRight');
  moveOne('Enter');
}

describe('a match of Word Search', () => {
  it('is won with the keyboard by finding four words', () => {
    const onFinish = sitAt(WordSearch);
    const [firstCell] = screen.getAllByRole('gridcell', { name: /row 1, column 1$/ });
    firstCell?.focus();

    for (const word of words().slice(0, 4)) {
      const { end, start } = findWord(word);
      walkTo(start);
      expect(screen.getByText('Now choose the last letter.')).toBeInTheDocument();
      walkTo(end);
    }

    expect(screen.getByText('You found most of the words!')).toBeInTheDocument();
    wait(1_500);
    expect(onFinish).toHaveBeenCalledWith(
      expect.objectContaining({ outcome: 'win', summary: 'Final score: you 4, CPU 0' })
    );
  });

  it('is lost when the CPU is left to find them all', () => {
    const onFinish = sitAt(WordSearch, { difficulty: 'hard' });
    expect(playOn(onFinish, () => undefined, { pace: 5_000 }).outcome).toBe('lose');
  });

  it('says so when a line is not a word, and lets go of a letter again', () => {
    sitAt(WordSearch);
    screen.getAllByRole('gridcell', { name: /row 1, column 1$/ })[0]?.focus();
    walkTo({ column: 0, row: 0 });
    walkTo({ column: 0, row: 0 });
    expect(screen.queryByText('Now choose the last letter.')).toBeNull();
    walkTo({ column: 0, row: 0 });
    walkTo({ column: 1, row: 0 });
    expect(screen.getByText("That's not one of the words.")).toBeInTheDocument();
    walkTo({ column: 0, row: 0 });
    fireEvent.keyDown(document.activeElement as Element, { key: 'Escape' });
    expect(screen.queryByText('Now choose the last letter.')).toBeNull();
  });

  it('is played with a finger: by dragging, and by tapping both ends', () => {
    sitAt(WordSearch);
    const grid = screen.getByRole('grid');
    let under: Element | null = null;
    document.elementFromPoint = () => under;

    const cellOf = ({ column, row }: Spot) =>
      screen.getByRole('gridcell', { name: new RegExp(`row ${row + 1}, column ${column + 1}$`) });

    const [first = '', second = ''] = words();
    const dragged = findWord(first);
    under = cellOf(dragged.start);
    fireEvent.pointerDown(grid);
    under = cellOf(dragged.end);
    fireEvent.pointerMove(grid);
    fireEvent.pointerUp(grid);

    const tapped = findWord(second);
    under = cellOf(tapped.start);
    fireEvent.pointerDown(grid);
    fireEvent.pointerUp(grid);
    under = cellOf(tapped.end);
    fireEvent.pointerDown(grid);

    expect(screen.getByText('You').parentElement).toHaveTextContent('2');
    fireEvent.pointerCancel(grid);
  });
});
