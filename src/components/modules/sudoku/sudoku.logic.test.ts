import { describe, expect, it } from 'vitest';

import {
  boxOf,
  candidatesFor,
  CELL_COUNT,
  clearNote,
  countSolutions,
  createPuzzle,
  createSolution,
  findConflicts,
  findHint,
  isSolved,
  notesToDigits,
  peersOf,
  SETUPS,
  SIZE,
  solve,
  toggleNote,
} from './sudoku.logic';

function isValidSolution(grid: number[]): boolean {
  const groups = Array.from({ length: SIZE }, () => new Set<number>());
  const columns = Array.from({ length: SIZE }, () => new Set<number>());
  const boxes = Array.from({ length: SIZE }, () => new Set<number>());
  grid.forEach((digit, index) => {
    groups[Math.floor(index / SIZE)]?.add(digit);
    columns[index % SIZE]?.add(digit);
    boxes[boxOf(index)]?.add(digit);
  });

  return [...groups, ...columns, ...boxes].every((set) => set.size === SIZE && !set.has(0));
}

describe('sudoku generation', () => {
  it('creates complete valid solutions', () => {
    for (let run = 0; run < 3; run++) expect(isValidSolution(createSolution())).toBe(true);
  });

  it.each(['easy', 'medium', 'hard'] as const)(
    'creates a %s puzzle with exactly one solution that matches its solution',
    (difficulty) => {
      const { puzzle, solution } = createPuzzle(SETUPS[difficulty].clues);

      expect(isValidSolution(solution)).toBe(true);
      expect(puzzle.filter((digit) => digit !== 0)).toHaveLength(SETUPS[difficulty].clues);
      expect(puzzle.every((digit, index) => digit === 0 || digit === solution[index])).toBe(true);
      expect(countSolutions(puzzle, 2)).toBe(1);
      expect(solve(puzzle)).toEqual(solution);
    }
  );

  it('gives harder puzzles fewer clues', () => {
    expect(SETUPS.easy.clues).toBeGreaterThan(SETUPS.medium.clues);
    expect(SETUPS.medium.clues).toBeGreaterThan(SETUPS.hard.clues);
  });
});

describe('sudoku solver', () => {
  it('reports no solution for a grid that already breaks the rules', () => {
    const grid = Array<number>(CELL_COUNT).fill(0);
    grid[0] = 5;
    grid[1] = 5;

    expect(countSolutions(grid)).toBe(0);
    expect(solve(grid)).toBeNull();
  });

  it('counts more than one solution on an empty grid', () => {
    expect(countSolutions(Array<number>(CELL_COUNT).fill(0), 2)).toBe(2);
  });
});

describe('sudoku rules helpers', () => {
  it('finds the 20 peers of a cell', () => {
    expect(peersOf(40)).toHaveLength(20);
    expect(peersOf(40)).not.toContain(40);
  });

  it('flags every cell in a duplicated pair, and nothing else', () => {
    const grid = Array<number>(CELL_COUNT).fill(0);
    grid[0] = 7;
    grid[8] = 7;
    grid[40] = 3;

    expect([...findConflicts(grid)].sort((first, second) => first - second)).toEqual([0, 8]);
  });

  it('lists candidates that are free in the row, column and box', () => {
    const grid = Array<number>(CELL_COUNT).fill(0);
    grid[1] = 1;
    grid[9] = 2;
    grid[SIZE * 4] = 3;

    expect(candidatesFor(grid, 0)).toEqual([4, 5, 6, 7, 8, 9]);
  });

  it('detects a completed board only when it matches the solution', () => {
    const { solution } = createPuzzle(SETUPS.easy.clues);
    const almost = [...solution];
    almost[0] = ((solution[0] as number) % SIZE) + 1;

    expect(isSolved(solution, solution)).toBe(true);
    expect(isSolved(almost, solution)).toBe(false);
  });

  it('hints at the selected cell when it is wrong or empty, otherwise the first one that is', () => {
    const { puzzle, solution } = createPuzzle(SETUPS.easy.clues);
    const empty = puzzle.findIndex((digit) => digit === 0);
    const given = puzzle.findIndex((digit) => digit !== 0);

    expect(findHint(puzzle, solution, empty)).toEqual({ index: empty, value: solution[empty] });
    expect(findHint(puzzle, solution, given)?.index).toBe(empty);
    expect(findHint(solution, solution, null)).toBeNull();
  });

  it('toggles and clears pencil marks as bit sets', () => {
    let notes = 0;
    notes = toggleNote(notes, 3);
    notes = toggleNote(notes, 7);
    expect(notesToDigits(notes)).toEqual([3, 7]);

    notes = clearNote(notes, 3);
    expect(notesToDigits(notes)).toEqual([7]);
    expect(notesToDigits(toggleNote(notes, 7))).toEqual([]);
  });
});
