import { describe, expect, it } from 'vitest';

import { cellAt } from '@/libraries/utilities/game/grid';

import {
  adjacentCells,
  countInColumn,
  countInRow,
  countTurns,
  createMarks,
  createPuzzle,
  entryCell,
  exitCell,
  findHint,
  GRID_SIZES,
  hasCrossings,
  isSolved,
  type Mark,
  nextMark,
  type Puzzle,
  SETUPS,
  solutionSides,
  trackSides,
} from './train-tracks.logic';

const seededRandom = (seed: number) => {
  let state = seed;

  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;

    return state / 4294967296;
  };
};

/**
 * A 4 × 4 puzzle whose track enters at the top left, goes along the top row, down the last column
 * to the bottom right.
 */
const PUZZLE: Puzzle = {
  columnClues: [1, 1, 1, 4],
  entryRow: 0,
  exitRow: 3,
  givens: [0, 15],
  rowClues: [4, 1, 1, 1],
  size: 4,
  solution: [0, 1, 2, 3, 7, 11, 15],
};

const marksWith = (cells: readonly number[], mark: Mark = 'track'): Mark[] => {
  const marks = createMarks({ ...PUZZLE, givens: [] });
  for (const cell of cells) marks[cell] = mark;

  return marks;
};

describe('train tracks rules', () => {
  it('lists the cells next to a cell with the side they are on', () => {
    expect(adjacentCells(4, 0)).toEqual([
      { cell: 1, side: 'right' },
      { cell: 4, side: 'bottom' },
    ]);
    expect(adjacentCells(4, 5)).toHaveLength(4);
  });

  it('starts with the given cells as track', () => {
    const marks = createMarks(PUZZLE);

    expect(marks.filter((mark) => mark === 'track')).toHaveLength(2);
    expect(marks[entryCell(PUZZLE)]).toBe('track');
    expect(marks[exitCell(PUZZLE)]).toBe('track');
  });

  it('cycles a mark from empty to track to cross and back', () => {
    expect(nextMark('empty')).toBe('track');
    expect(nextMark('track')).toBe('cross');
    expect(nextMark('cross')).toBe('empty');
  });

  it('counts the track in a row and a column', () => {
    const marks = marksWith(PUZZLE.solution);

    expect(countInRow(marks, 4, 0)).toBe(4);
    expect(countInColumn(marks, 4, 3)).toBe(4);
  });

  it('reaches towards neighbouring track, and out of the board at the entry and the exit', () => {
    const marks = marksWith(PUZZLE.solution);

    expect(trackSides(marks, PUZZLE, 0)).toEqual(['right', 'left']);
    expect(trackSides(marks, PUZZLE, 3)).toEqual(['bottom', 'left']);
    expect(trackSides(marks, PUZZLE, 15)).toEqual(['top', 'right']);
  });

  it('shows a piece that starts on the board in the shape of the solution', () => {
    expect(solutionSides(PUZZLE, 0)).toEqual(['right', 'left']);
    expect(solutionSides(PUZZLE, 7)).toEqual(['top', 'bottom']);
    expect(solutionSides(PUZZLE, 15)).toEqual(['top', 'right']);
  });

  it('is solved by an unbroken track that matches every number', () => {
    expect(isSolved(marksWith(PUZZLE.solution), PUZZLE)).toBe(true);
  });

  it('is not solved with a gap, an extra cell or a wrong count', () => {
    expect(isSolved(marksWith([0, 1, 2, 3, 7, 15]), PUZZLE)).toBe(false);
    expect(isSolved(marksWith([...PUZZLE.solution, 5]), PUZZLE)).toBe(false);
    expect(isSolved(marksWith(PUZZLE.solution, 'cross'), PUZZLE)).toBe(false);
  });

  it('is not solved when a loop of track sits apart from the line', () => {
    const loopPuzzle: Puzzle = { ...PUZZLE, columnClues: [3, 3, 1, 4], rowClues: [4, 2, 2, 1] };
    const marks = marksWith([...PUZZLE.solution, 4, 5, 8, 9]);

    expect(isSolved(marks, loopPuzzle)).toBe(false);
  });

  it('hints at a wrong piece of track first, then at a missing one', () => {
    expect(findHint(marksWith([0, 1, 5]), PUZZLE)).toEqual({ cell: 5, mark: 'empty' });
    expect(findHint(marksWith([0, 1]), PUZZLE)).toEqual({ cell: 2, mark: 'track' });
    expect(findHint(marksWith(PUZZLE.solution), PUZZLE)).toBeNull();
  });
});

describe('createPuzzle', () => {
  const puzzles = GRID_SIZES.flatMap((size) =>
    (['easy', 'medium', 'hard'] as const).flatMap((difficulty) =>
      [1, 2, 3].map((seed) => createPuzzle(size, difficulty, seededRandom(seed * size)))
    )
  );

  it('makes a solution that solves its own puzzle', () => {
    for (const puzzle of puzzles) {
      const marks = createMarks(puzzle).map((): Mark => 'empty');
      for (const cell of puzzle.solution) marks[cell] = 'track';

      expect(isSolved(marks, puzzle)).toBe(true);
    }
  });

  it('runs from the entry on the left edge to the exit on the right edge', () => {
    for (const puzzle of puzzles) {
      expect(puzzle.solution[0]).toBe(cellAt(puzzle.size, puzzle.entryRow, 0));
      expect(puzzle.solution.at(-1)).toBe(cellAt(puzzle.size, puzzle.exitRow, puzzle.size - 1));
    }
  });

  it('never lets the track touch itself, except where it crosses over itself', () => {
    for (const puzzle of puzzles) {
      const cells = [...new Set(puzzle.solution)];

      for (const cell of cells) {
        const touching = adjacentCells(puzzle.size, cell).filter((next) =>
          cells.includes(next.cell)
        );

        const isEnd = cell === entryCell(puzzle) || cell === exitCell(puzzle);
        const isCrossing = puzzle.solution.indexOf(cell) !== puzzle.solution.lastIndexOf(cell);
        expect(touching).toHaveLength(isCrossing ? 4 : isEnd ? 1 : 2);
      }
    }
  });

  it('only crosses itself on hard, and does so on most hard puzzles', () => {
    const crossingCounts = (difficulty: 'easy' | 'hard' | 'medium') =>
      GRID_SIZES.flatMap((size) =>
        Array.from({ length: 10 }, (_, seed) =>
          hasCrossings(createPuzzle(size, difficulty, seededRandom(seed + 3 * size)))
        )
      );

    expect(crossingCounts('easy').some(Boolean)).toBe(false);
    expect(crossingCounts('medium').some(Boolean)).toBe(false);
    const hard = crossingCounts('hard');
    expect(hard.filter(Boolean).length).toBeGreaterThan(hard.length / 2);
  });

  it('is solved by a track that goes straight over a crossing twice, and not with an arm missing', () => {
    let puzzle = createPuzzle(7, 'hard', seededRandom(1));

    for (let seed = 2; !hasCrossings(puzzle) && seed < 20; seed++) {
      puzzle = createPuzzle(7, 'hard', seededRandom(seed));
    }

    expect(hasCrossings(puzzle)).toBe(true);
    const marks = createMarks(puzzle).map((): Mark => 'empty');
    for (const cell of puzzle.solution) marks[cell] = 'track';
    expect(isSolved(marks, puzzle)).toBe(true);

    const crossing = puzzle.solution.find(
      (cell) => puzzle.solution.indexOf(cell) !== puzzle.solution.lastIndexOf(cell)
    ) as number;

    const arm = adjacentCells(puzzle.size, crossing)[0]?.cell as number;
    marks[arm] = 'empty';
    expect(isSolved(marks, puzzle)).toBe(false);
  });

  it('gives every row and column the number of its track cells', () => {
    for (const puzzle of puzzles) {
      const marks = createMarks(puzzle).map((): Mark => 'empty');
      for (const cell of puzzle.solution) marks[cell] = 'track';

      puzzle.rowClues.forEach((clue, row) =>
        expect(countInRow(marks, puzzle.size, row)).toBe(clue)
      );
      puzzle.columnClues.forEach((clue, column) =>
        expect(countInColumn(marks, puzzle.size, column)).toBe(clue)
      );
    }
  });

  it('always shows the entry and the exit, and only cells of the track', () => {
    for (const puzzle of puzzles) {
      expect(puzzle.givens).toContain(entryCell(puzzle));
      expect(puzzle.givens).toContain(exitCell(puzzle));
      puzzle.givens.forEach((cell) => expect(puzzle.solution).toContain(cell));
    }
  });

  it('turns a little on easy, more on medium, and winds on hard', () => {
    for (const size of GRID_SIZES) {
      const turns = (difficulty: 'easy' | 'hard' | 'medium') =>
        Array.from({ length: 12 }, (_, seed) =>
          countTurns(createPuzzle(size, difficulty, seededRandom(seed + 7 * size)))
        );

      turns('easy').forEach((count) => expect(count).toBeLessThanOrEqual(4));

      const average = (counts: number[]) =>
        counts.reduce((sum, count) => sum + count, 0) / counts.length;

      expect(average(turns('medium'))).toBeGreaterThan(average(turns('easy')));
      expect(average(turns('hard'))).toBeGreaterThan(average(turns('medium')));
    }
  });

  it('counts the turns of a track, including the ones at the entry and the exit', () => {
    expect(countTurns(PUZZLE)).toBe(2);
    expect(
      countTurns({ ...PUZZLE, entryRow: 0, exitRow: 0, size: 4, solution: [0, 1, 2, 3] })
    ).toBe(0);
  });

  it('shows less of the track on harder levels', () => {
    expect(SETUPS.easy.givenShare).toBeGreaterThan(SETUPS.medium.givenShare);
    expect(SETUPS.medium.givenShare).toBeGreaterThan(SETUPS.hard.givenShare);
  });
});
