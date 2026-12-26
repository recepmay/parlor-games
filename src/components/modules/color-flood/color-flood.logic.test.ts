import { describe, expect, it } from 'vitest';

import {
  absorbsCells,
  bestColor,
  createGrid,
  createLevel,
  flood,
  floodedCells,
  greedyMoves,
  isFlooded,
  SETUPS,
  sizeOf,
} from './color-flood.logic';

/** A 3 by 3 grid:  0 0 1 / 2 0 1 / 2 2 1 */
const SMALL = [0, 0, 1, 2, 0, 1, 2, 2, 1];

describe('flooding', () => {
  it('finds the connected block containing the corner', () => {
    expect([...floodedCells(SMALL)].sort()).toEqual([0, 1, 4]);
  });

  it('does not join cells that only touch diagonally', () => {
    expect([...floodedCells([0, 1, 1, 0])]).toEqual([0]);
    expect(floodedCells([0, 1, 1, 0]).has(3)).toBe(false);
  });

  it('repaints the whole corner block and absorbs matching neighbours', () => {
    const next = flood(SMALL, 1);

    expect(next).toEqual([1, 1, 1, 2, 1, 1, 2, 2, 1]);
    expect(floodedCells(next).size).toBe(6);
  });

  it('leaves the grid unchanged when the corner colour is chosen again', () => {
    expect(flood(SMALL, 0)).toBe(SMALL);
  });

  it('does not change the grid it was given', () => {
    const copy = [...SMALL];

    flood(SMALL, 2);

    expect(SMALL).toEqual(copy);
  });

  it('knows when every cell is one colour', () => {
    expect(isFlooded([3, 3, 3, 3])).toBe(true);
    expect(isFlooded(SMALL)).toBe(false);
    expect(isFlooded(flood(SMALL, 1))).toBe(false);
    expect(isFlooded(flood(flood(SMALL, 1), 2))).toBe(true);
  });

  it('only counts a colour as useful if it joins more cells', () => {
    expect(absorbsCells(SMALL, 0)).toBe(false);
    expect(absorbsCells(SMALL, 1)).toBe(true);
    expect(absorbsCells(SMALL, 2)).toBe(true);
    expect(absorbsCells(SMALL, 3)).toBe(false);
  });
});

describe('greedy solver', () => {
  it('picks the colour that grows the block most and none when finished', () => {
    expect(bestColor(SMALL, 3)).toBe(1);
    expect(bestColor([0, 0, 0, 0], 3)).toBeNull();
  });

  it('solves a grid in a known number of moves', () => {
    expect(greedyMoves(SMALL, 3)).toBe(2);
    expect(greedyMoves([2, 2, 2, 2], 3)).toBe(0);
  });

  it('always finishes, on many random grids', () => {
    for (let run = 0; run < 30; run++) {
      const grid = createGrid(10, 6);
      const moves = greedyMoves(grid, 6);
      expect(moves).toBeGreaterThanOrEqual(0);
      expect(moves).toBeLessThan(100);
    }
  });
});

describe('levels', () => {
  it.each(['easy', 'medium', 'hard'] as const)('creates a winnable %s level', (difficulty) => {
    const { colors, extraMoves, size } = SETUPS[difficulty];
    const { grid, moveLimit } = createLevel(difficulty);

    expect(grid).toHaveLength(size * size);
    expect(sizeOf(grid)).toBe(size);
    expect(Math.max(...grid)).toBeLessThan(colors);
    expect(isFlooded(grid)).toBe(false);
    expect(moveLimit).toBe(greedyMoves(grid, colors) + extraMoves);
  });

  it('gives less slack as the difficulty goes up', () => {
    expect(SETUPS.easy.extraMoves).toBeGreaterThan(SETUPS.medium.extraMoves);
    expect(SETUPS.medium.extraMoves).toBeGreaterThan(SETUPS.hard.extraMoves);
    expect(SETUPS.hard.size).toBeGreaterThan(SETUPS.easy.size);
  });
});
