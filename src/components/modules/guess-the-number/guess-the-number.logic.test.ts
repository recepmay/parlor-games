import { describe, expect, it } from 'vitest';

import {
  bestPossibleGuesses,
  createGuessGame,
  type GuessState,
  makeGuess,
  parseGuess,
  RANGES,
} from './guess-the-number.logic';

const RANGE = { highest: 100, lowest: 1 };

function guess(state: GuessState, input: string): GuessState {
  const attempt = makeGuess(state, input);
  if (!attempt.ok) throw new Error(`Guess "${input}" was refused: ${attempt.error}`);

  return attempt.state;
}

describe('createGuessGame', () => {
  it('picks a secret inside the range for every difficulty', () => {
    for (const range of Object.values(RANGES)) {
      for (let round = 0; round < 50; round++) {
        const { secret } = createGuessGame(range);
        expect(secret).toBeGreaterThanOrEqual(range.lowest);
        expect(secret).toBeLessThanOrEqual(range.highest);
      }
    }
  });

  it('gives harder difficulties a wider range', () => {
    expect(RANGES.easy.highest).toBeLessThan(RANGES.medium.highest);
    expect(RANGES.medium.highest).toBeLessThan(RANGES.hard.highest);
  });

  it('uses the secret it is given', () => {
    expect(createGuessGame(RANGE, 42).secret).toBe(42);
  });
});

describe('makeGuess', () => {
  it('says higher when the guess is below the secret and lower when above', () => {
    const afterLow = guess(createGuessGame(RANGE, 60), '30');
    const afterHigh = guess(afterLow, '90');

    expect(afterLow.guesses[0]?.hint).toBe('higher');
    expect(afterHigh.guesses[1]?.hint).toBe('lower');
  });

  it('narrows the possible range after each hint', () => {
    let state = createGuessGame(RANGE, 60);
    state = guess(state, '30');
    state = guess(state, '90');
    state = guess(state, '50');

    expect(state.lowestPossible).toBe(51);
    expect(state.highestPossible).toBe(89);
  });

  it('detects the correct answer and counts every attempt', () => {
    let state = createGuessGame(RANGE, 60);
    state = guess(state, '10');
    state = guess(state, '60');

    expect(state.status).toBe('won');
    expect(state.guesses).toHaveLength(2);
    expect(state.guesses[1]?.hint).toBe('correct');
  });

  it('refuses text that is not a whole number', () => {
    const state = createGuessGame(RANGE, 60);

    for (const input of ['', '  ', 'abc', '12.5', '-4', '1e3']) {
      expect(makeGuess(state, input)).toEqual({ error: 'invalid', ok: false });
    }
  });

  it('refuses numbers outside the range without counting them', () => {
    const state = createGuessGame(RANGE, 60);

    expect(makeGuess(state, '0')).toEqual({ error: 'out-of-range', ok: false });
    expect(makeGuess(state, '101')).toEqual({ error: 'out-of-range', ok: false });
    expect(state.guesses).toHaveLength(0);
  });

  it('refuses a number that was already guessed', () => {
    const state = guess(createGuessGame(RANGE, 60), '30');

    expect(makeGuess(state, ' 30 ')).toEqual({ error: 'repeated', ok: false });
  });

  it('refuses further guesses once the game is won', () => {
    const state = guess(createGuessGame(RANGE, 60), '60');

    expect(makeGuess(state, '61').ok).toBe(false);
  });

  it('does not change the state it was given', () => {
    const state = createGuessGame(RANGE, 60);

    makeGuess(state, '30');

    expect(state.guesses).toHaveLength(0);
  });
});

describe('parseGuess', () => {
  it('accepts whole numbers with surrounding spaces', () => {
    expect(parseGuess(' 42 ')).toBe(42);
  });
});

describe('bestPossibleGuesses', () => {
  it('is the number of halvings needed to isolate one number', () => {
    expect(bestPossibleGuesses({ highest: 100, lowest: 1 })).toBe(7);
    expect(bestPossibleGuesses({ highest: 50, lowest: 1 })).toBe(6);
    expect(bestPossibleGuesses({ highest: 1000, lowest: 1 })).toBe(10);
  });
});
