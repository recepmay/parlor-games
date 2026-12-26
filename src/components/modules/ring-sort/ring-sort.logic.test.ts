import { describe, expect, it } from 'vitest';

import {
  canMove,
  createPuzzle,
  isSolved,
  legalMoves,
  mixedPegCount,
  moveRing,
  type Peg,
  RING_COLORS,
  type Setup,
  SETUPS,
  solvedPegs,
  sortedPegCount,
} from './ring-sort.logic';

const seededRandom = (seed: number) => {
  let state = seed;

  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;

    return state / 4294967296;
  };
};

const stateKey = (pegs: readonly Peg[]) => pegs.map((peg) => peg.join(',')).join('|');

/** Breadth-first search over every position, to prove a puzzle can be solved. */
function canBeSolved(start: readonly Peg[], setup: Setup): boolean {
  const seen = new Set([stateKey(start)]);
  let frontier: (readonly Peg[])[] = [start];

  while (frontier.length > 0) {
    const next: (readonly Peg[])[] = [];

    for (const pegs of frontier) {
      if (isSolved(pegs)) return true;

      for (const move of legalMoves(pegs, setup.pegCapacity)) {
        const after = moveRing(pegs, move, setup.pegCapacity);
        const key = stateKey(after);

        if (!seen.has(key)) {
          seen.add(key);
          next.push(after);
        }
      }
    }

    frontier = next;
  }

  return false;
}

describe('ring sort rules', () => {
  it('starts solved with one color on each peg and the rest empty', () => {
    const pegs = solvedPegs(SETUPS.medium);

    expect(isSolved(pegs)).toBe(true);
    expect(pegs.filter((peg) => peg.length === 0)).toHaveLength(1);
  });

  it('moves the top ring and only when the target has room', () => {
    const pegs: Peg[] = [['red', 'blue'], ['yellow'], ['green', 'green']];

    expect(moveRing(pegs, { from: 0, to: 1 }, 2)).toEqual([
      ['red'],
      ['yellow', 'blue'],
      ['green', 'green'],
    ]);
    expect(canMove(pegs, { from: 0, to: 2 }, 2)).toBe(false);
    expect(canMove(pegs, { from: 1, to: 1 }, 2)).toBe(false);
    expect(moveRing(pegs, { from: 0, to: 2 }, 2)).toEqual(pegs);
  });

  it('does not change the pegs it was given', () => {
    const pegs: Peg[] = [['red'], []];

    moveRing(pegs, { from: 0, to: 1 }, 2);

    expect(pegs).toEqual([['red'], []]);
  });

  it('is not solved while a color is split over two pegs', () => {
    expect(isSolved([['red', 'red'], ['red'], []])).toBe(false);
    expect(isSolved([['red', 'red', 'red'], [], []])).toBe(true);
  });

  it('counts mixed pegs and finished pegs', () => {
    const setup = SETUPS.easy;
    const pegs: Peg[] = [['red', 'red', 'red'], ['blue', 'yellow'], ['yellow', 'blue', 'blue'], []];

    expect(mixedPegCount(pegs)).toBe(2);
    expect(sortedPegCount(pegs, setup)).toBe(1);
  });
});

describe('ring sort puzzles', () => {
  for (const difficulty of ['easy', 'medium', 'hard'] as const) {
    it(`keeps every ring and never starts solved on ${difficulty}`, () => {
      const setup = SETUPS[difficulty];

      for (let seed = 1; seed <= 40; seed++) {
        const pegs = createPuzzle(setup, seededRandom(seed));

        expect(isSolved(pegs)).toBe(false);
        expect(mixedPegCount(pegs)).toBeGreaterThanOrEqual(setup.minimumMixedPegs);
        expect(pegs.every((peg) => peg.length <= setup.pegCapacity)).toBe(true);

        for (const color of RING_COLORS.slice(0, setup.colorCount)) {
          expect(pegs.flat().filter((ring) => ring === color)).toHaveLength(setup.ringsPerColor);
        }
      }
    });
  }

  it('makes many different puzzles', () => {
    const puzzles = new Set(
      Array.from({ length: 30 }, (_, seed) =>
        stateKey(createPuzzle(SETUPS.medium, seededRandom(seed + 1)))
      )
    );

    expect(puzzles.size).toBeGreaterThan(25);
  });

  it('can always be solved', () => {
    for (let seed = 1; seed <= 12; seed++) {
      expect(canBeSolved(createPuzzle(SETUPS.easy, seededRandom(seed)), SETUPS.easy)).toBe(true);
    }
  });
});
