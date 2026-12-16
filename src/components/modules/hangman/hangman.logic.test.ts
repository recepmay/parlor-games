import { describe, expect, it } from 'vitest';

import {
  guessLetter,
  type HangmanState,
  isLost,
  isWon,
  MAX_MISSES,
  misses,
  partsAfter,
  revealedIndexes,
} from './hangman.logic';

const start = (word: string): HangmanState => ({ guessed: [], word });
const guessAll = (state: HangmanState, letters: string) => [...letters].reduce(guessLetter, state);

describe('hangman rules', () => {
  it('reveals every occurrence of a correct letter', () => {
    const state = guessLetter(start('balloon'), 'l');
    expect([...revealedIndexes(state)]).toEqual([2, 3]);
    expect(misses(state)).toEqual([]);
  });

  it('counts only wrong letters as misses and ignores repeats', () => {
    let state = guessAll(start('cat'), 'zzxz');
    expect(misses(state)).toEqual(['z', 'x']);
    state = guessLetter(state, 'c');
    expect(misses(state)).toHaveLength(2);
  });

  it('is won when every letter is guessed', () => {
    expect(isWon(guessAll(start('cat'), 'tac'))).toBe(true);
    expect(isWon(guessAll(start('cat'), 'ta'))).toBe(false);
  });

  it('is lost after six misses and then accepts no more guesses', () => {
    const lost = guessAll(start('cat'), 'bdefgh');
    expect(misses(lost)).toHaveLength(MAX_MISSES);
    expect(isLost(lost)).toBe(true);
    expect(guessLetter(lost, 'c')).toBe(lost);
  });

  it('builds the figure one part at a time, head first', () => {
    expect(partsAfter(0)).toEqual([]);
    expect(partsAfter(1)).toEqual(['head']);
    expect(partsAfter(3)).toEqual(['head', 'body', 'leftArm']);
    expect(partsAfter(6)).toHaveLength(6);
    expect(partsAfter(9)).toHaveLength(6);
  });
});
