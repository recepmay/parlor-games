import type { Difficulty } from '@/types/game';

export const ROUND_COUNT = 3;

/** Standard typing convention: five characters count as one word. */
const CHARACTERS_PER_WORD = 5;

/** The CPU's typing speed in words per minute. */
export const CPU_WORDS_PER_MINUTE: Record<Difficulty, number> = { easy: 22, hard: 55, medium: 38 };

export function charactersPerSecond(wordsPerMinute: number): number {
  return (wordsPerMinute * CHARACTERS_PER_WORD) / 60;
}

/** How many leading characters of `typed` match `phrase` without a mistake. */
export function correctPrefixLength(phrase: string, typed: string): number {
  let length = 0;

  while (length < typed.length && length < phrase.length && typed[length] === phrase[length]) {
    length++;
  }

  return length;
}

export function isComplete(phrase: string, typed: string): boolean {
  return typed === phrase;
}

export function wordsPerMinute(characterCount: number, elapsedMs: number): number {
  if (elapsedMs <= 0) return 0;

  return Math.round(characterCount / CHARACTERS_PER_WORD / (elapsedMs / 60000));
}
