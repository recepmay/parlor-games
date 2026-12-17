import { describe, expect, it } from 'vitest';

import {
  beginMemorise,
  beginRecall,
  type BlitzState,
  cellsForLevel,
  createGame,
  missedCells,
  nextLevel,
  POINTS_PER_CELL,
  POINTS_PER_LEVEL,
  POINTS_PER_SECOND_LEFT,
  positionOf,
  recallSeconds,
  RULES,
  selectCell,
  START_LIVES,
  timeUp,
} from './color-memory-blitz.logic';

const SEED = 12345;

/** Brings a game to the point where the player has to recall the pattern. */
const toRecall = (state: BlitzState): BlitzState => beginRecall(beginMemorise(state));

/** A cell that is not part of the pattern. */
const darkCell = (state: BlitzState): number => {
  const total = RULES[state.difficulty].gridSize ** 2;
  return (
    Array.from({ length: total }, (_, index) => index).find(
      (cell) => !state.pattern.includes(cell)
    ) ?? 0
  );
};

/** Finds every lit cell, with the given number of seconds left on the clock. */
const findAll = (state: BlitzState, secondsLeft = 0): BlitzState =>
  state.pattern.reduce((current, cell) => selectCell(current, cell, secondsLeft), state);

describe('a new game', () => {
  it('starts on level one with full lives, counting down to the pattern', () => {
    const state = createGame('medium', SEED);

    expect(state.level).toBe(1);
    expect(state.lives).toBe(START_LIVES);
    expect(state.score).toBe(0);
    expect(state.phase).toBe('countdown');
  });

  it('lights the right number of distinct cells inside the grid', () => {
    for (const difficulty of ['easy', 'medium', 'hard'] as const) {
      const state = createGame(difficulty, SEED);

      expect(state.pattern).toHaveLength(RULES[difficulty].startCells);
      expect(new Set(state.pattern).size).toBe(state.pattern.length);
      for (const cell of state.pattern) {
        expect(cell).toBeGreaterThanOrEqual(0);
        expect(cell).toBeLessThan(RULES[difficulty].gridSize ** 2);
        expect(state.colours[cell]).toBeDefined();
      }
    }
  });

  it('is deterministic: the same seed gives the same pattern, another seed another', () => {
    expect(createGame('easy', SEED)).toEqual(createGame('easy', SEED));
    expect(createGame('easy', SEED).pattern).not.toEqual(createGame('easy', SEED + 1).pattern);
  });
});

describe('levels', () => {
  it('light one more cell on every level, and never more than the grid allows', () => {
    expect(cellsForLevel('easy', 1)).toBe(3);
    expect(cellsForLevel('easy', 2)).toBe(4);
    expect(cellsForLevel('easy', 50)).toBeLessThan(RULES.easy.gridSize ** 2);
  });

  it('give more recall time for longer patterns', () => {
    expect(recallSeconds(5)).toBeGreaterThan(recallSeconds(3));
  });

  it('turn up the cell count when a level is cleared', () => {
    let state = findAll(toRecall(createGame('easy', SEED)));
    expect(state.phase).toBe('cleared');

    state = nextLevel(state);
    expect(state.level).toBe(2);
    expect(state.pattern).toHaveLength(4);
    expect(state.phase).toBe('countdown');
    expect(state.selected).toEqual([]);
  });
});

describe('phases', () => {
  it('only accept taps while recalling', () => {
    const state = createGame('easy', SEED);
    const cell = state.pattern[0] ?? 0;

    expect(selectCell(state, cell, 5)).toBe(state);
    expect(selectCell(beginMemorise(state), cell, 5).selected).toEqual([]);
  });

  it('cannot skip ahead out of order', () => {
    const state = createGame('easy', SEED);

    expect(beginRecall(state)).toBe(state);
    expect(beginMemorise(toRecall(state))).toEqual(toRecall(state));
  });
});

describe('scoring', () => {
  it('scores points for each lit cell found', () => {
    const state = toRecall(createGame('easy', SEED));
    const next = selectCell(state, state.pattern[0] ?? 0, 5);

    expect(next.score).toBe(POINTS_PER_CELL);
    expect(next.selected).toHaveLength(1);
    expect(next.phase).toBe('recall');
  });

  it('adds a level bonus and a bonus for the time left when the pattern is complete', () => {
    const state = findAll(toRecall(createGame('easy', SEED)), 7);

    expect(state.score).toBe(
      POINTS_PER_CELL * 3 + POINTS_PER_LEVEL * 1 + 7 * POINTS_PER_SECOND_LEFT
    );
    expect(state.highestLevel).toBe(1);
  });

  it('does not count the same cell twice', () => {
    const state = toRecall(createGame('easy', SEED));
    const cell = state.pattern[0] ?? 0;
    const once = selectCell(state, cell, 5);

    expect(selectCell(once, cell, 5)).toBe(once);
  });
});

describe('mistakes', () => {
  it('cost a life and fail the level when a dark cell is tapped', () => {
    const state = toRecall(createGame('easy', SEED));
    const failed = selectCell(state, darkCell(state), 5);

    expect(failed.phase).toBe('failed');
    expect(failed.lives).toBe(START_LIVES - 1);
    expect(missedCells(failed)).toHaveLength(state.pattern.length);
  });

  it('cost a life when time runs out', () => {
    const failed = timeUp(toRecall(createGame('easy', SEED)));

    expect(failed.phase).toBe('failed');
    expect(failed.lives).toBe(START_LIVES - 1);
  });

  it('ignore a timer that fires outside the recall phase', () => {
    const state = createGame('easy', SEED);

    expect(timeUp(state)).toBe(state);
  });

  it('replay the same level with a new pattern', () => {
    const state = toRecall(createGame('easy', SEED));
    const failed = selectCell(state, darkCell(state), 5);
    const retry = nextLevel(failed);

    expect(retry.level).toBe(1);
    expect(retry.phase).toBe('countdown');
    expect(retry.lives).toBe(START_LIVES - 1);
    expect(retry.pattern).not.toEqual(state.pattern);
  });

  it('end the game when the last life is gone', () => {
    let state = createGame('easy', SEED);
    for (let attempt = 0; attempt < START_LIVES; attempt++) {
      state = toRecall(attempt === 0 ? state : nextLevel(state));
      state = timeUp(state);
    }

    expect(state.phase).toBe('finished');
    expect(state.isWon).toBe(false);
  });
});

describe('winning', () => {
  it('finishes with a win when the goal level is cleared', () => {
    let state = createGame('easy', SEED);
    for (let level = 1; level < RULES.easy.goalLevel; level++) {
      state = nextLevel(findAll(toRecall(state), 3));
    }
    state = findAll(toRecall(state), 3);

    expect(state.phase).toBe('finished');
    expect(state.isWon).toBe(true);
    expect(state.highestLevel).toBe(RULES.easy.goalLevel);
  });

  it('keeps the highest level after a loss', () => {
    let state = nextLevel(findAll(toRecall(createGame('easy', SEED)), 3));
    state = timeUp(toRecall(state));

    expect(state.highestLevel).toBe(1);
  });
});

describe('positionOf', () => {
  it('counts rows and columns from one', () => {
    expect(positionOf(0, 4)).toEqual({ column: 1, row: 1 });
    expect(positionOf(6, 4)).toEqual({ column: 3, row: 2 });
    expect(positionOf(15, 4)).toEqual({ column: 4, row: 4 });
  });
});
