import {
  type FreshMemory,
  orderFresh,
  rememberDealt,
} from '@/libraries/utilities/game/fresh-picks';
import { levelsByDistance } from '@/libraries/utilities/game/levels';
import { shuffle } from '@/libraries/utilities/game/random';
import { isLevel, type Level } from '@/types/game';

export interface PlayedStatement {
  /** What the player chose, or null when time ran out. */
  choice: boolean | null;
  isCorrect: boolean;
  points: number;
}

export interface RoundState {
  bestStreak: number;
  correctCount: number;
  lastAnswer: null | PlayedStatement;
  phase: 'answered' | 'asking' | 'finished';
  score: number;
  statementIndex: number;
  statements: readonly Statement[];
  /** Correct answers in a row, up to and including the latest. */
  streak: number;
}

export interface Statement {
  difficulty: Level;
  explanation: string;
  isTrue: boolean;
  statement: string;
}

export const STATEMENTS_PER_ROUND = 12;

/** Remembers which statements this player has seen, so a new round starts with unseen ones. */
const FRESH_STATEMENTS: FreshMemory<Statement> = {
  keyOf: (statement) => statement.statement,
  scope: 'true-or-false',
};

export const SECONDS_BY_DIFFICULTY: Record<Level, number> = {
  easy: 12,
  hard: 6,
  medium: 8,
  veryEasy: 18,
  veryHard: 4,
};

export const BASE_POINTS = 10;

/** Each correct answer in a row beyond the first adds this many points, up to the cap below. */
export const STREAK_BONUS_POINTS = 5;
export const STREAK_BONUS_LIMIT = 5;

/** A round counts as won when this many statements were judged correctly. */
export const WIN_THRESHOLD = 8;

export function advance(state: RoundState): RoundState {
  if (state.phase !== 'answered') return state;
  const statementIndex = state.statementIndex + 1;
  if (statementIndex >= state.statements.length) return { ...state, phase: 'finished' };

  return { ...state, lastAnswer: null, phase: 'asking', statementIndex };
}

/** Judges the player's choice for the current statement. Pass `null` when time runs out. */
export function answerStatement(
  state: RoundState,
  choice: boolean | null,
  secondsLeft: number
): RoundState {
  if (state.phase !== 'asking') return state;
  const statement = state.statements[state.statementIndex];
  if (!statement) return state;

  const isCorrect = choice === statement.isTrue;
  const streak = isCorrect ? state.streak + 1 : 0;
  const points = isCorrect ? pointsFor(streak, secondsLeft) : 0;

  return {
    ...state,
    bestStreak: Math.max(state.bestStreak, streak),
    correctCount: state.correctCount + (isCorrect ? 1 : 0),
    lastAnswer: { choice, isCorrect, points },
    phase: 'answered',
    score: state.score + points,
    streak,
  };
}

/** Picks the statements for a round in random order, the chosen difficulty first. */
export function buildRound(
  statements: readonly Statement[],
  difficulty: Level,
  count = STATEMENTS_PER_ROUND,
  shuffleItems: <T>(items: readonly T[]) => T[] = shuffle
): Statement[] {
  const ordered = levelsByDistance(difficulty).flatMap((tier) =>
    orderFresh(
      FRESH_STATEMENTS,
      statements.filter((statement) => statement.difficulty === tier),
      shuffleItems
    )
  );

  const dealt = ordered.slice(0, count);
  rememberDealt(FRESH_STATEMENTS, dealt);

  return shuffleItems(dealt);
}

export function createRound(statements: readonly Statement[]): RoundState {
  return {
    bestStreak: 0,
    correctCount: 0,
    lastAnswer: null,
    phase: statements.length > 0 ? 'asking' : 'finished',
    score: 0,
    statementIndex: 0,
    statements,
    streak: 0,
  };
}

/** Keeps the statements whose difficulty is known. The file is data, so it is checked at run time. */
export function parseStatements(
  raw: readonly (Omit<Statement, 'difficulty'> & { difficulty: string })[]
): Statement[] {
  return raw.flatMap((entry) => {
    const difficulty = entry.difficulty;
    if (!isLevel(difficulty)) return [];

    return [{ ...entry, difficulty }];
  });
}

/** Base points, a bonus for a streak, and a point for each second left. */
export function pointsFor(streak: number, secondsLeft: number): number {
  const streakBonus = Math.min(Math.max(streak - 1, 0), STREAK_BONUS_LIMIT) * STREAK_BONUS_POINTS;

  return BASE_POINTS + streakBonus + Math.max(0, Math.floor(secondsLeft));
}
