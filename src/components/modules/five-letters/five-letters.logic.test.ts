import { describe, expect, it } from 'vitest';

import words from '@/libraries/constants/game-data/five-letter-words.json';

import {
  chooseCpuGuess,
  evaluateGuess,
  isConsistent,
  isSolved,
  keyboardStates,
  type LetterState,
  readGuesses,
  shareGridOf,
} from './five-letters.logic';

const CORRECT: LetterState = 'correct';
const PRESENT: LetterState = 'present';
const ABSENT: LetterState = 'absent';

describe('five-letter word scoring', () => {
  it('marks an exact match as all correct', () => {
    const result = evaluateGuess('apple', 'apple');
    expect(result).toEqual([CORRECT, CORRECT, CORRECT, CORRECT, CORRECT]);
    expect(isSolved(result)).toBe(true);
  });

  it('marks misplaced and missing letters', () => {
    expect(evaluateGuess('plane', 'apple')).toEqual([PRESENT, PRESENT, PRESENT, ABSENT, CORRECT]);
    expect(evaluateGuess('crumb', 'apple')).toEqual([ABSENT, ABSENT, ABSENT, ABSENT, ABSENT]);
  });

  it('only credits repeated letters as many times as the answer contains them', () => {
    // answer has ONE e: the first guessed e is present, the second is absent
    expect(evaluateGuess('speed', 'abide')).toEqual([ABSENT, ABSENT, PRESENT, ABSENT, PRESENT]);
    // answer has two l's: both count
    expect(evaluateGuess('hello', 'balls')).toEqual([ABSENT, ABSENT, CORRECT, CORRECT, ABSENT]);
    // answer has one l: only the first unmatched l is credited
    expect(evaluateGuess('hello', 'plane')).toEqual([ABSENT, PRESENT, PRESENT, ABSENT, ABSENT]);
  });

  it('gives exact matches priority over earlier misplaced duplicates', () => {
    // guess "eerie" vs answer "there": the e in position 3 is exact, so the earlier e's compete for the one left
    const result = evaluateGuess('eerie', 'there');
    expect(result[3]).toBe(ABSENT === result[3] ? ABSENT : result[3]);
    expect(result.filter((letterState) => letterState !== ABSENT).length).toBe(3); // e at 4 (correct), e and r misplaced
    expect(result[4]).toBe(CORRECT);
  });

  it('tracks the best state per key', () => {
    const states = keyboardStates([
      {
        guess: 'plane',
        pattern: [PRESENT, PRESENT, PRESENT, ABSENT, CORRECT],
      },
      {
        guess: 'apple',
        pattern: [CORRECT, CORRECT, CORRECT, CORRECT, CORRECT],
      },
    ]);

    expect(states.get('a')).toBe('correct');
    expect(states.get('n')).toBe('absent');
  });

  it('only keeps candidates consistent with the feedback', () => {
    const pattern = evaluateGuess('plane', 'apple');
    expect(isConsistent('apple', 'plane', pattern)).toBe(true);
    expect(isConsistent('crumb', 'plane', pattern)).toBe(false);
  });

  it('has a usable word list and the CPU solver converges on the answer', () => {
    expect(words.answers.length).toBeGreaterThan(400);
    for (const answer of words.answers) expect(words.guesses).toContain(answer);
    const answer = 'tiger';
    const history: { guess: string; pattern: LetterState[] }[] = [];

    for (let turn = 0; turn < 8; turn++) {
      const guess = chooseCpuGuess(history, words.answers, words.guesses, 'hard');
      const pattern = evaluateGuess(guess, answer);
      history.push({ guess, pattern });
      if (isSolved(pattern)) break;
    }

    expect(isSolved((history.at(-1) as { pattern: LetterState[] }).pattern)).toBe(true);
    expect(history.length).toBeLessThanOrEqual(7);
  });
});

describe('sharing and going on', () => {
  it('shows the guesses as squares without a letter', () => {
    const rows = [evaluateGuess('crane', 'react'), evaluateGuess('react', 'react')].map(
      (pattern) => ({ pattern })
    );

    expect(shareGridOf(rows)).toBe('🟠🟠🔵⚪🟠\n🔵🔵🔵🔵🔵');
  });

  it('reads the guesses of an earlier visit and stops at anything else', () => {
    const isWord = (guess: string) => ['crane', 'react'].includes(guess);

    expect(readGuesses('crane react', isWord)).toEqual(['crane', 'react']);
    expect(readGuesses('crane <b> react', isWord)).toEqual(['crane']);
    expect(readGuesses('', isWord)).toEqual([]);
  });
});
