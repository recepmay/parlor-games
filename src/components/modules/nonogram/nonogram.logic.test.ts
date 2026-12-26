import { describe, expect, it } from 'vitest';

import {
  CELL_EMPTY,
  CELL_FILLED,
  CELL_MARKED,
  cluesFor,
  createPicture,
  cycleCell,
  filledCells,
  lineClues,
  lineMatches,
  matchesClues,
  SETUPS,
  solveByLogic,
} from './nonogram.logic';

const PLUS = [
  [false, false, true, false, false],
  [false, false, true, false, false],
  [true, true, true, true, true],
  [false, false, true, false, false],
  [false, false, true, false, false],
].flat();

describe('nonogram clues', () => {
  it('lists the runs of filled cells, and 0 for an empty line', () => {
    expect(lineClues([true, true, false, true, false])).toEqual([2, 1]);
    expect(lineClues([false, false, false])).toEqual([0]);
    expect(lineClues([true, true, true])).toEqual([3]);
    expect(lineClues([true, false, true, false, true])).toEqual([1, 1, 1]);
  });

  it('builds the row and column clues of a picture', () => {
    expect(cluesFor(PLUS, 5)).toEqual({
      columns: [[1], [1], [5], [1], [1]],
      rows: [[1], [1], [5], [1], [1]],
    });
  });

  it('checks whether one line already shows its clue', () => {
    expect(lineMatches([true, true, false, true], [2, 1])).toBe(true);
    expect(lineMatches([true, false, false, true], [2, 1])).toBe(false);
  });
});

describe('nonogram checking', () => {
  const clues = cluesFor(PLUS, 5);

  it('accepts the picture, and ignores marked cells', () => {
    const cells = PLUS.map((filled) => (filled ? CELL_FILLED : CELL_MARKED));

    expect(matchesClues(filledCells(cells), 5, clues)).toBe(true);
  });

  it('rejects a picture with a missing or extra cell', () => {
    const missing = [...PLUS];
    missing[12] = false;
    const extra = [...PLUS];
    extra[0] = true;

    expect(matchesClues(missing, 5, clues)).toBe(false);
    expect(matchesClues(extra, 5, clues)).toBe(false);
  });

  it('cycles cells with each tool', () => {
    expect(cycleCell(CELL_EMPTY, 'fill')).toBe(CELL_FILLED);
    expect(cycleCell(CELL_FILLED, 'fill')).toBe(CELL_EMPTY);
    expect(cycleCell(CELL_MARKED, 'fill')).toBe(CELL_FILLED);
    expect(cycleCell(CELL_EMPTY, 'mark')).toBe(CELL_MARKED);
    expect(cycleCell(CELL_MARKED, 'mark')).toBe(CELL_EMPTY);
    expect(cycleCell(CELL_FILLED, 'mark')).toBe(CELL_MARKED);
  });
});

describe('nonogram solver and generator', () => {
  it('solves a puzzle by logic and returns the same picture', () => {
    expect(solveByLogic(5, cluesFor(PLUS, 5))).toEqual(PLUS);
  });

  it('gives up on a puzzle with more than one answer', () => {
    // A diagonal pair can sit either way round: the clues cannot decide.
    const ambiguous = [true, false, false, true];

    expect(solveByLogic(2, cluesFor(ambiguous, 2))).toBeNull();
  });

  it.each(['easy', 'medium', 'hard'] as const)(
    'creates %s pictures that logic alone can solve',
    (difficulty) => {
      const { size } = SETUPS[difficulty];

      for (let run = 0; run < 4; run++) {
        const picture = createPicture(size);
        const clues = cluesFor(picture, size);

        expect(picture).toHaveLength(size * size);
        expect([...clues.rows, ...clues.columns].every((clue) => clue[0] !== 0)).toBe(true);
        expect(solveByLogic(size, clues)).toEqual(picture);
      }
    }
  );

  it('uses bigger grids for harder levels', () => {
    expect(SETUPS.easy.size).toBeLessThan(SETUPS.medium.size);
    expect(SETUPS.medium.size).toBeLessThan(SETUPS.hard.size);
  });
});
