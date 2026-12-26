import type { Difficulty } from '@/types/game';

import { chance, pick } from '@/libraries/utilities/game/random';

export const WORD_LENGTH = 5;
export const MAX_GUESSES = 7;

export type LetterState = 'absent' | 'correct' | 'present';

/**
 * Scores a guess against the answer with the standard two-pass rule so repeated
 * letters are handled correctly: exact matches are claimed first, then each
 * remaining answer letter can mark at most one other guess letter as "present".
 */
export function evaluateGuess(guess: string, answer: string): LetterState[] {
  const result: LetterState[] = Array(guess.length).fill('absent');
  const remaining = new Map<string, number>();

  for (let index = 0; index < guess.length; index++) {
    if (guess[index] === answer[index]) result[index] = 'correct';
    else remaining.set(answer[index] as string, (remaining.get(answer[index] as string) ?? 0) + 1);
  }

  for (let index = 0; index < guess.length; index++) {
    if (result[index] === 'correct') continue;
    const letter = guess[index] as string;
    const left = remaining.get(letter) ?? 0;

    if (left > 0) {
      result[index] = 'present';
      remaining.set(letter, left - 1);
    }
  }

  return result;
}

export const isSolved = (pattern: readonly LetterState[]) =>
  pattern.every((state) => state === 'correct');

const SHARE_SQUARES: Record<LetterState, string> = { absent: '⚪', correct: '🔵', present: '🟠' };

/** One row of squares for each guess: shows how it went, and not a single letter. */
export const shareGridOf = (rows: readonly { pattern: readonly LetterState[] }[]): string =>
  rows.map((row) => row.pattern.map((state) => SHARE_SQUARES[state]).join('')).join('\n');

/** The guesses of a run that was left and is opened again. Anything that is not a guess ends the list. */
export function readGuesses(text: string, isWord: (guess: string) => boolean): string[] {
  const guesses = text.split(' ').slice(0, MAX_GUESSES);
  const end = guesses.findIndex((guess) => !isWord(guess));

  return end === -1 ? guesses : guesses.slice(0, end);
}

const RANK: Record<LetterState, number> = { absent: 0, correct: 2, present: 1 };

/** A candidate answer is consistent if it would have produced exactly the feedback seen. */
export function isConsistent(
  candidate: string,
  guess: string,
  pattern: readonly LetterState[]
): boolean {
  const produced = evaluateGuess(guess, candidate);

  return produced.every((state, index) => state === pattern[index]);
}

/** Best known state per letter, for colouring the on-screen keyboard. */
export function keyboardStates(
  rows: readonly { guess: string; pattern: readonly LetterState[] }[]
): Map<string, LetterState> {
  const states = new Map<string, LetterState>();

  for (const { guess, pattern } of rows) {
    [...guess].forEach((letter, index) => {
      const state = pattern[index] as LetterState;
      const current = states.get(letter);
      if (!current || RANK[state] > RANK[current]) states.set(letter, state);
    });
  }

  return states;
}

const OPENERS = ['raise', 'stare', 'crane', 'slate', 'tales'];
const CARELESS_CHANCE: Record<Difficulty, number> = { easy: 0.5, hard: 0, medium: 0.15 };

/** CPU guess: filters the answer list by all feedback so far, with some carelessness on lower levels. */
export function chooseCpuGuess(
  history: readonly { guess: string; pattern: readonly LetterState[] }[],
  answers: readonly string[],
  validGuesses: readonly string[],
  difficulty: Difficulty
): string {
  if (chance(CARELESS_CHANCE[difficulty])) return pick(validGuesses);

  const candidates = answers.filter((word) =>
    history.every((row) => isConsistent(word, row.guess, row.pattern))
  );

  if (history.length === 0 && difficulty === 'hard')
    return pick(OPENERS.filter((word) => validGuesses.includes(word)));

  return pick(candidates.length ? candidates : answers);
}
