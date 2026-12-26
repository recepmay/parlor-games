import { describe, expect, it } from 'vitest';

import {
  buildWordIndex,
  type ChainState,
  checkWord,
  chooseComputerWord,
  createChain,
  forfeit,
  playWord,
  wordsPlayedBy,
} from './word-chain.logic';

const WORDS = [
  'apple',
  'eagle',
  'elephant',
  'tiger',
  'tree',
  'rabbit',
  'tent',
  'tab',
  'bat',
  'zebra',
];

const DICTIONARY = new Set(WORDS);
const INDEX = buildWordIndex(WORDS);

const play = (state: ChainState, ...words: string[]): ChainState =>
  words.reduce((current, word) => playWord(current, word), state);

describe('checkWord', () => {
  it('accepts any dictionary word to start the chain', () => {
    expect(checkWord(createChain(), 'Apple', DICTIONARY)).toEqual({ ok: true, word: 'apple' });
  });

  it('requires the next word to start with the last letter of the previous one', () => {
    const state = play(createChain(), 'apple');

    expect(checkWord(state, 'eagle', DICTIONARY)).toEqual({ ok: true, word: 'eagle' });
    expect(checkWord(state, 'tiger', DICTIONARY)).toEqual({ ok: false, reason: 'wrong-letter' });
  });

  it('refuses a word that has already been played', () => {
    const state = play(createChain(), 'tab', 'bat');

    expect(checkWord(state, 'tab', DICTIONARY)).toEqual({ ok: false, reason: 'repeated' });
  });

  it('refuses words that are not in the dictionary', () => {
    expect(checkWord(createChain(), 'xyzzy', DICTIONARY)).toEqual({ ok: false, reason: 'unknown' });
  });

  it('refuses words that are too short and entries that are not letters', () => {
    expect(checkWord(createChain(), 'at', DICTIONARY)).toEqual({ ok: false, reason: 'too-short' });
    expect(checkWord(createChain(), 'ice cream', DICTIONARY)).toEqual({
      ok: false,
      reason: 'letters-only',
    });
    expect(checkWord(createChain(), 'tab1', DICTIONARY)).toEqual({
      ok: false,
      reason: 'letters-only',
    });
  });
});

describe('the chain', () => {
  it('hands the turn to the other player after every word', () => {
    let state = createChain();
    expect(state.current).toBe(1);

    state = playWord(state, 'apple');
    expect(state.current).toBe(2);
    state = playWord(state, 'eagle');
    expect(state.current).toBe(1);
  });

  it('counts the words in the chain and the words each player played', () => {
    const state = play(createChain(), 'apple', 'eagle', 'elephant');

    expect(state.chain).toHaveLength(3);
    expect(wordsPlayedBy(state, 1)).toBe(2);
    expect(wordsPlayedBy(state, 2)).toBe(1);
  });

  it('ends the round with the player whose turn it was as the loser', () => {
    const state = forfeit(play(createChain(), 'apple'), 'timeout');

    expect(state.status).toBe('ended');
    expect(state.loser).toBe(2);
    expect(state.endReason).toBe('timeout');
  });

  it('does not accept words or another forfeit once the round has ended', () => {
    const ended = forfeit(createChain(), 'gave-up');

    expect(playWord(ended, 'apple')).toBe(ended);
    expect(forfeit(ended, 'timeout')).toBe(ended);
  });
});

describe('chooseComputerWord', () => {
  it('has nothing to say before the first word', () => {
    expect(chooseComputerWord(createChain(), INDEX, 'medium')).toBeNull();
  });

  it('plays an unused word that starts with the required letter', () => {
    const state = play(createChain(), 'apple');

    for (let round = 0; round < 20; round++) {
      expect(['eagle', 'elephant']).toContain(chooseComputerWord(state, INDEX, 'medium'));
    }
  });

  it('never repeats a word that was played', () => {
    const state = play(createChain(), 'apple', 'eagle');

    expect(chooseComputerWord(state, INDEX, 'medium')).toBe('elephant');
  });

  it('keeps to short words on easy while they last', () => {
    const state = play(createChain(), 'apple');

    for (let round = 0; round < 20; round++) {
      expect(chooseComputerWord(state, INDEX, 'easy')).toBe('eagle');
    }
  });

  it('returns null when every word for the letter has been used', () => {
    const state = play(createChain(), 'apple', 'eagle');

    expect(chooseComputerWord(state, buildWordIndex(['eagle']), 'medium')).toBeNull();
  });

  it('sets a trap on hard by picking the word that leaves the fewest replies', () => {
    const index = buildWordIndex(['tab', 'tent', 'tree', 'bat', 'bad', 'bar', 'tux', 'xylem']);
    const state = play(createChain(), 'lot');

    // `tree` ends in e and nothing in the index starts with e, so it leaves no reply at all.
    for (let round = 0; round < 10; round++) {
      expect(chooseComputerWord(state, index, 'hard')).toBe('tree');
    }
  });
});
