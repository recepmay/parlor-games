import { describe, expect, it } from 'vitest';

import { opponentOf, outcomeOf, PLAYERS } from './two-player';

describe('two-player helpers', () => {
  it('names the other side', () => {
    expect(opponentOf(1)).toBe(2);
    expect(opponentOf(2)).toBe(1);
    expect(PLAYERS).toEqual([1, 2]);
  });

  it('reports player 1 as the winner of a win and player 2 as the winner of a loss', () => {
    expect(outcomeOf(1)).toBe('win');
    expect(outcomeOf(2)).toBe('lose');
    expect(outcomeOf(null)).toBe('draw');
  });
});
