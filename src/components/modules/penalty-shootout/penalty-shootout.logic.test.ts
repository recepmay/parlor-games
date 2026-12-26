import { describe, expect, it } from 'vitest';

import { chooseDive, isSaved, nextKicker, shootoutWinner } from './penalty-shootout.logic';

const GOAL = true;
const MISS = false;

describe('penalty shootout rules', () => {
  it('stays open while either side can still win', () => {
    expect(shootoutWinner([GOAL], [])).toBeNull();
    expect(shootoutWinner([GOAL, GOAL], [GOAL, MISS])).toBeNull();
  });

  it('ends early when the trailing side cannot catch up', () => {
    // A 3-0 after three kicks each: B has two kicks left, at most 2 goals.
    expect(shootoutWinner([GOAL, GOAL, GOAL], [MISS, MISS, MISS])).toBe('first');
    // A has scored four, B has missed three and has two left.
    expect(shootoutWinner([GOAL, GOAL, GOAL, GOAL], [MISS, MISS, MISS])).toBe('first');
    // B leads 2-0 after two each; A has three left, so it is still open.
    expect(shootoutWinner([MISS, MISS], [GOAL, GOAL])).toBeNull();
    // B leads 3-0 after A has taken 3 and B has taken 3: A has 2 left (max 2).
    expect(shootoutWinner([MISS, MISS, MISS], [GOAL, GOAL, GOAL])).toBe('second');
  });

  it('uses the kicks remaining mid-pair', () => {
    // After A's 5th kick (goal) and B's 4th: A 3, B 3, B has one kick left.
    expect(shootoutWinner([GOAL, GOAL, GOAL, MISS, MISS], [GOAL, GOAL, GOAL, MISS])).toBeNull();
    // A 4, B 2 after 5 and 4 kicks: B has one left (max 3) < 4.
    expect(shootoutWinner([GOAL, GOAL, GOAL, GOAL, MISS], [GOAL, GOAL, MISS, MISS])).toBe('first');
  });

  it('goes to sudden death when level after five each', () => {
    const firstKicks = [GOAL, MISS, GOAL, MISS, GOAL];
    const secondKicks = [MISS, GOAL, MISS, GOAL, GOAL];
    expect(shootoutWinner(firstKicks, secondKicks)).toBeNull();
    // Sudden death: A scores, B hasn't kicked yet: not decided.
    expect(shootoutWinner([...firstKicks, GOAL], secondKicks)).toBeNull();
    // B misses: A wins.
    expect(shootoutWinner([...firstKicks, GOAL], [...secondKicks, MISS])).toBe('first');
    // Both score: continue.
    expect(shootoutWinner([...firstKicks, GOAL], [...secondKicks, GOAL])).toBeNull();
    // A misses, B scores: B wins.
    expect(shootoutWinner([...firstKicks, MISS], [...secondKicks, GOAL])).toBe('second');
  });

  it('alternates kickers with A first', () => {
    expect(nextKicker([], [])).toBe('first');
    expect(nextKicker([GOAL], [])).toBe('second');
    expect(nextKicker([GOAL], [MISS])).toBe('first');
  });

  it('saves only when keeper and kicker pick the same corner', () => {
    expect(isSaved('topLeft', 'topLeft')).toBe(true);
    expect(isSaved('topLeft', 'topRight')).toBe(false);
  });

  it('easy keeper ignores history (still returns a valid corner)', () => {
    for (let index = 0; index < 50; index++)
      expect(['topLeft', 'topRight', 'bottomLeft', 'bottomRight']).toContain(
        chooseDive(['topLeft', 'topLeft'], 'easy')
      );
  });
});
