import { describe, expect, it } from 'vitest';

import {
  flagsLeft,
  hitMine,
  isCleared,
  placeMines,
  reveal,
  SETUPS,
  toggleFlag,
} from './minesweeper.logic';

describe('minesweeper', () => {
  const setup = SETUPS.medium;

  it('places the right number of mines and keeps the first click and its neighbours clear', () => {
    for (let attempt = 0; attempt < 30; attempt += 1) {
      const field = placeMines(setup, 4, 4);

      expect(field.flat().filter((cell) => cell.mine)).toHaveLength(setup.mines);

      for (let row = 3; row <= 5; row += 1) {
        for (let column = 3; column <= 5; column += 1) {
          expect(field[row]?.[column]?.mine).toBe(false);
        }
      }
    }
  });

  it('counts adjacent mines', () => {
    const field = placeMines(setup, 0, 0);
    const mineCount = field.flat().reduce((total, cell) => total + (cell.mine ? 1 : 0), 0);

    expect(mineCount).toBe(setup.mines);
    expect(field.flat().every((cell) => cell.adjacent >= 0 && cell.adjacent <= 8)).toBe(true);
  });

  it('opens an area on the first click', () => {
    const opened = reveal(placeMines(setup, 5, 5), 5, 5);

    expect(opened.flat().filter((cell) => cell.revealed).length).toBeGreaterThan(1);
    expect(hitMine(opened)).toBe(false);
  });

  it('is cleared once every safe cell is open, and flags are counted', () => {
    let field = placeMines(setup, 5, 5);
    field.forEach((cells, row) =>
      cells.forEach((cell, column) => {
        if (!cell.mine) field = reveal(field, row, column);
      })
    );

    expect(isCleared(field)).toBe(true);
    expect(flagsLeft(toggleFlag(field, 0, 0), setup)).toBeLessThanOrEqual(setup.mines);
  });
});
