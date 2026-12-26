import { describe, expect, it } from 'vitest';

import { cellAt } from '@/libraries/utilities/game/grid';

import {
  createPuzzle,
  findConflicts,
  findHint,
  findSolutions,
  GRID_SIZES,
  isSolved,
  type Mark,
  NEXT_MARK,
  touches,
} from './kings.logic';

const seededRandom = (seed: number) => {
  let state = seed;

  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;

    return state / 4294967296;
  };
};

const marksWithKings = (size: number, cells: number[]): Mark[] =>
  Array.from({ length: size * size }, (_, cell) => (cells.includes(cell) ? 'king' : 'empty'));

describe('kings rules', () => {
  it('cycles a cell from empty to a dot, to a king, and back', () => {
    expect(NEXT_MARK.empty).toBe('note');
    expect(NEXT_MARK.note).toBe('king');
    expect(NEXT_MARK.king).toBe('empty');
  });

  it('counts a corner as touching', () => {
    expect(touches(5, 6, 12)).toBe(true);
    expect(touches(5, 6, 8)).toBe(false);
    expect(touches(5, 4, 5)).toBe(false);
  });
});

describe('kings puzzles', () => {
  for (const size of GRID_SIZES) {
    it(`has regions, a solution and exactly one answer at ${size} by ${size}`, () => {
      for (let seed = 1; seed <= 8; seed++) {
        const puzzle = createPuzzle(size, seededRandom(seed * size));
        const solutionCells = puzzle.solution.map((column, row) => cellAt(size, row, column));

        expect(new Set(puzzle.regions).size).toBe(size);
        expect(puzzle.regions.every((region) => region >= 0 && region < size)).toBe(true);
        expect(isSolved(marksWithKings(size, solutionCells), puzzle)).toBe(true);
        expect(findSolutions(puzzle.regions, size, 2)).toEqual([puzzle.solution]);
      }
    });
  }

  it('keeps every region in one piece', () => {
    const size = 7;
    const puzzle = createPuzzle(size, seededRandom(11));

    for (let region = 0; region < size; region++) {
      const cells = puzzle.regions.flatMap((other, cell) => (other === region ? [cell] : []));
      const reached = new Set([cells[0] as number]);
      const queue = [cells[0] as number];

      while (queue.length > 0) {
        const cell = queue.shift() as number;

        for (const next of cells) {
          if (
            !reached.has(next) &&
            Math.abs(next - cell) !== 0 &&
            (Math.abs(next - cell) === 1
              ? Math.floor(next / size) === Math.floor(cell / size)
              : Math.abs(next - cell) === size)
          ) {
            reached.add(next);
            queue.push(next);
          }
        }
      }

      expect(reached.size).toBe(cells.length);
    }
  });

  it('flags kings that share a row, a column, a region or a corner', () => {
    const puzzle = createPuzzle(5, seededRandom(2));

    expect(findConflicts(marksWithKings(5, [0, 4]), puzzle).cells.size).toBe(2);
    expect(findConflicts(marksWithKings(5, [0, 20]), puzzle).cells.has(0)).toBe(true);
    expect(isSolved(marksWithKings(5, [0, 6]), puzzle)).toBe(false);
  });

  it('suggests the first solution king that is not placed yet', () => {
    const puzzle = createPuzzle(6, seededRandom(4));
    const firstKing = cellAt(6, 0, puzzle.solution[0] as number);

    expect(findHint(marksWithKings(6, []), puzzle)).toBe(firstKing);
    const secondKing = cellAt(6, 1, puzzle.solution[1] as number);
    expect(findHint(marksWithKings(6, [firstKing]), puzzle)).toBe(secondKing);
  });

  it('makes different puzzles each time', () => {
    const puzzles = new Set(
      Array.from({ length: 20 }, (_, seed) =>
        createPuzzle(6, seededRandom(seed + 1)).regions.join('')
      )
    );

    expect(puzzles.size).toBeGreaterThan(15);
  });
});
