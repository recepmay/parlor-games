import { describe, expect, it } from 'vitest';

import {
  createSecret,
  isSolved,
  paletteFor,
  PEG_COLORS,
  scoreGuess,
  SETUPS,
} from './hidden-code.logic';

describe('hidden code scoring', () => {
  it('counts exact matches and misplaced colours', () => {
    expect(
      scoreGuess(['red', 'blue', 'green', 'yellow'], ['red', 'green', 'blue', 'white'])
    ).toEqual({
      exact: 1,
      misplaced: 2,
    });
  });

  it('recognises a solved code', () => {
    const feedback = scoreGuess(
      ['red', 'blue', 'green', 'yellow'],
      ['red', 'blue', 'green', 'yellow']
    );

    expect(feedback).toEqual({ exact: 4, misplaced: 0 });
    expect(isSolved(feedback, SETUPS.medium)).toBe(true);
  });

  it('never counts a repeated colour more often than it appears in the code', () => {
    // One red in the code. Guessing three reds: one exact, the rest earn nothing.
    expect(scoreGuess(['red', 'blue', 'green', 'yellow'], ['red', 'red', 'red', 'white'])).toEqual({
      exact: 1,
      misplaced: 0,
    });
    // The red is in the wrong place: it is reported once, not three times.
    expect(scoreGuess(['blue', 'red', 'green', 'yellow'], ['red', 'red', 'red', 'white'])).toEqual({
      exact: 1,
      misplaced: 0,
    });
    expect(scoreGuess(['red', 'red', 'blue', 'blue'], ['blue', 'blue', 'red', 'red'])).toEqual({
      exact: 0,
      misplaced: 4,
    });
  });

  it('rejects a guess of the wrong length', () => {
    expect(() => scoreGuess(['red', 'blue', 'green', 'yellow'], ['red'])).toThrow();
  });
});

describe('hidden code setup', () => {
  it('makes a code of the right length using only the colours of that level', () => {
    for (const setup of Object.values(SETUPS)) {
      const secret = createSecret(setup);
      expect(secret).toHaveLength(setup.length);
      secret.forEach((color) => expect(paletteFor(setup)).toContain(color));
    }
  });

  it('uses more colours and a longer code as the level rises', () => {
    expect(SETUPS.easy.colors).toBeLessThan(SETUPS.medium.colors);
    expect(SETUPS.medium.colors).toBeLessThan(SETUPS.hard.colors);
    expect(SETUPS.hard.length).toBeGreaterThan(SETUPS.medium.length);
    expect(SETUPS.hard.colors).toBeLessThanOrEqual(PEG_COLORS.length);
  });
});
