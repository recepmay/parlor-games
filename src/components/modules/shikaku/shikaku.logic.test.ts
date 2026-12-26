import { describe, expect, it } from 'vitest';

import {
  areaOf,
  assignColors,
  cellsOf,
  createPuzzle,
  findHint,
  GRID_SIZES,
  isRectRight,
  isSolved,
  placeRect,
  type Puzzle,
  type Rect,
  rectAt,
  rectBetween,
  touches,
} from './shikaku.logic';

const seededRandom = (seed: number) => {
  let state = seed;

  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;

    return state / 4294967296;
  };
};

describe('shikaku rules', () => {
  it('draws the rectangle between two opposite corners, whichever way round', () => {
    expect(rectBetween(5, 6, 18)).toEqual({ height: 3, left: 1, top: 1, width: 3 });
    expect(rectBetween(5, 18, 6)).toEqual({ height: 3, left: 1, top: 1, width: 3 });
  });

  it('takes away a rectangle that a new one overlaps', () => {
    const first: Rect = { height: 2, left: 0, top: 0, width: 2 };
    const second: Rect = { height: 2, left: 3, top: 0, width: 2 };
    const over: Rect = { height: 1, left: 1, top: 1, width: 3 };

    const rects = placeRect([first, second], over, 5);

    expect(rects).toEqual([over]);
    expect(rectAt(rects, 5, 12)).toBeUndefined();
  });

  it('accepts a rectangle with exactly one matching number', () => {
    const puzzle: Puzzle = { clues: { 1: 4 }, size: 4, solution: [] };

    expect(isRectRight({ height: 2, left: 0, top: 0, width: 2 }, puzzle)).toBe(true);
    expect(isRectRight({ height: 1, left: 0, top: 0, width: 3 }, puzzle)).toBe(false);
    expect(isRectRight({ height: 2, left: 2, top: 0, width: 2 }, puzzle)).toBe(false);
  });
});

describe('shikaku puzzles', () => {
  for (const difficulty of ['easy', 'medium', 'hard'] as const) {
    for (const size of GRID_SIZES) {
      it(`covers the grid with a solution on ${difficulty} at ${size} by ${size}`, () => {
        for (let seed = 1; seed <= 15; seed++) {
          const puzzle = createPuzzle(size, difficulty, seededRandom(seed * size));
          const covered = puzzle.solution.flatMap((rect) => cellsOf(rect, size));

          expect(new Set(covered).size).toBe(size * size);
          expect(covered).toHaveLength(size * size);
          expect(Object.keys(puzzle.clues)).toHaveLength(puzzle.solution.length);
          expect(isSolved(puzzle.solution, puzzle)).toBe(true);
          expect(puzzle.solution.every((rect) => areaOf(rect) >= 2)).toBe(true);
        }
      });
    }
  }

  it('is not solved by an empty board and offers a rectangle of the solution as a hint', () => {
    const puzzle = createPuzzle(6, 'medium', seededRandom(7));

    expect(isSolved([], puzzle)).toBe(false);
    expect(puzzle.solution).toContainEqual(findHint([], puzzle));
    expect(findHint(puzzle.solution, puzzle)).toBeNull();
  });

  it('makes different puzzles each time', () => {
    const puzzles = new Set(
      Array.from({ length: 20 }, (_, seed) => {
        const puzzle = createPuzzle(7, 'medium', seededRandom(seed + 1));

        return JSON.stringify(puzzle.clues);
      })
    );

    expect(puzzles.size).toBeGreaterThan(15);
  });
});

describe('rectangle colours', () => {
  const grid = (size: number): Rect[] =>
    Array.from({ length: size * size }, (_, index) => ({
      height: 1,
      left: index % size,
      top: Math.floor(index / size),
      width: 1,
    }));

  it('never gives neighbouring rectangles the same colour', () => {
    const rects = grid(6);
    const colors = assignColors(rects, 12);

    rects.forEach((first, firstIndex) =>
      rects.forEach((second, secondIndex) => {
        if (firstIndex < secondIndex && touches(first, second)) {
          expect(colors[firstIndex]).not.toBe(colors[secondIndex]);
        }
      })
    );
  });

  it('gives every rectangle its own colour while the colours last', () => {
    const colors = assignColors(grid(3).slice(0, 9), 12);

    expect(new Set(colors).size).toBe(9);
  });

  it('knows which rectangles touch', () => {
    const base = { height: 2, left: 0, top: 0, width: 2 };

    expect(touches(base, { height: 2, left: 2, top: 1, width: 2 })).toBe(true);
    expect(touches(base, { height: 2, left: 2, top: 2, width: 2 })).toBe(false);
  });
});
