import { describe, expect, it } from 'vitest';

import {
  type Arrow,
  blockersOf,
  canLeave,
  cellKey,
  createPuzzle,
  findHint,
  GRID_SIZES,
  pathAhead,
} from './arrows.logic';

const seededRandom = (seed: number) => {
  let state = seed;

  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;

    return state / 4294967296;
  };
};

const arrow = (id: number, cells: [number, number][], direction: Arrow['direction']): Arrow => ({
  cells: cells.map(([row, column]) => ({ column, row })),
  direction,
  id,
});

describe('arrows rules', () => {
  it('slides over the cells in front of the head, up to the edge', () => {
    const right = arrow(
      0,
      [
        [1, 0],
        [1, 1],
      ],
      'right'
    );

    expect(pathAhead(right, 4).map(cellKey)).toEqual(['1,2', '1,3']);
  });

  it('is blocked by another arrow in front of it, and frees up when that one is gone', () => {
    const left = arrow(
      0,
      [
        [0, 3],
        [0, 2],
      ],
      'left'
    );

    const wall = arrow(
      1,
      [
        [0, 0],
        [1, 0],
      ],
      'down'
    );

    expect(canLeave(left, [left, wall], 4)).toBe(false);
    expect(blockersOf(left, [left, wall], 4).map((other) => other.id)).toEqual([1]);
    expect(canLeave(left, [left], 4)).toBe(true);
  });

  it('suggests an arrow that can leave now', () => {
    const left = arrow(
      0,
      [
        [0, 3],
        [0, 2],
      ],
      'left'
    );

    const wall = arrow(
      1,
      [
        [0, 0],
        [1, 0],
      ],
      'down'
    );

    expect(findHint([left, wall], 4)?.id).toBe(1);
    expect(findHint([], 4)).toBeNull();
  });
});

describe('arrows puzzles', () => {
  for (const difficulty of ['easy', 'medium', 'hard'] as const) {
    for (const size of GRID_SIZES) {
      it(`can always be cleared on ${difficulty} at ${size} by ${size}`, () => {
        for (let seed = 1; seed <= 15; seed++) {
          const puzzle = createPuzzle(size, difficulty, seededRandom(seed * size));
          let remaining = puzzle.arrows;
          expect(remaining.length).toBeGreaterThan(1);

          // Taking out an arrow never blocks another, so any arrow that can leave may go first.
          while (remaining.length > 0) {
            const next = remaining.find((candidate) => canLeave(candidate, remaining, size));
            expect(next).toBeDefined();
            remaining = remaining.filter((other) => other !== next);
          }
        }
      });
    }
  }

  it('keeps every arrow inside the grid, without overlaps', () => {
    const puzzle = createPuzzle(8, 'hard', seededRandom(3));
    const cells = puzzle.arrows.flatMap((each) => each.cells.map(cellKey));

    expect(new Set(cells).size).toBe(cells.length);
    expect(
      puzzle.arrows.every((each) => each.cells.every((cell) => cell.row < 8 && cell.column < 8))
    ).toBe(true);
  });

  it('makes different puzzles each time', () => {
    const layouts = new Set(
      Array.from({ length: 20 }, (_, seed) =>
        createPuzzle(7, 'medium', seededRandom(seed + 1))
          .arrows.map((each) => each.cells.map(cellKey).join('>'))
          .join('|')
      )
    );

    expect(layouts.size).toBeGreaterThan(15);
  });

  it('has arrows that depend on each other on the harder levels', () => {
    const puzzle = createPuzzle(8, 'hard', seededRandom(5));
    const blockedAtStart = puzzle.arrows.filter((each) => !canLeave(each, puzzle.arrows, 8));

    expect(blockedAtStart.length).toBeGreaterThan(0);
  });
});
