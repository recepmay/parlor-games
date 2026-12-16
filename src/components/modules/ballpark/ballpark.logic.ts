import type { Difficulty } from '@/types/game';

import { gaussian } from '@/libraries/utilities/random';

export const ROUND_COUNT = 6;

export interface BallparkQuestion {
  answer: number;
  kind: QuestionKind;
  prompt: string;
  unit: string;
}

export type QuestionKind = 'quantity' | 'year';

export type RoundWinner = 'cpu' | 'none' | 'you';

/**
 * How far off a guess is. Quantities use relative error, so guessing 2× or ½× the
 * truth is equally wrong whatever the scale; years use plain distance in years.
 */
export function errorOf(kind: QuestionKind, guess: number, answer: number): number {
  return kind === 'year' ? Math.abs(guess - answer) : Math.abs(guess - answer) / Math.abs(answer);
}

/** Accepts "1,234", "1 234", "1234.5" and surrounding spaces. Returns null for anything else. */
export function parseNumber(input: string): null | number {
  const cleaned = input.trim().replace(/[,\s_]/g, '');
  if (!/^-?\d+(\.\d+)?$/.test(cleaned)) return null;
  const value = Number(cleaned);
  return Number.isFinite(value) ? value : null;
}

export function roundWinner(question: BallparkQuestion, you: number, cpu: number): RoundWinner {
  const youError = errorOf(question.kind, you, question.answer);
  const cpuError = errorOf(question.kind, cpu, question.answer);
  return youError === cpuError ? 'none' : youError < cpuError ? 'you' : 'cpu';
}

const SPREAD: Record<Difficulty, { quantity: number; year: number }> = {
  easy: { quantity: 1.1, year: 40 },
  hard: { quantity: 0.22, year: 5 },
  medium: { quantity: 0.55, year: 15 },
};

/** Quantities are guessed on a log scale (people misjudge by factors); years by a few decades at worst. */
export function cpuGuess(question: BallparkQuestion, difficulty: Difficulty): number {
  const spread = SPREAD[difficulty];
  if (question.kind === 'year') return Math.round(question.answer + gaussian(0, spread.year));
  const guess = question.answer * Math.exp(gaussian(0, spread.quantity));
  const magnitude = Math.pow(10, Math.max(0, Math.floor(Math.log10(guess)) - 1));
  return Math.max(1, Math.round(guess / magnitude) * magnitude);
}

export function judge(you: number, cpu: number): 'draw' | 'lose' | 'win' {
  return you === cpu ? 'draw' : you > cpu ? 'win' : 'lose';
}
