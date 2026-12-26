import type { Difficulty } from '@/types/game';

import { pick, randomInt } from '@/libraries/utilities/game/random';
import { opponentOf, type Player } from '@/libraries/utilities/game/two-player';

export interface AnswerFeedback {
  expected: number;
  isCorrect: boolean;
  /** Points earned by this answer: zero when it was wrong. */
  points: number;
}

export type DuelPhase = 'finished' | 'handover' | 'playing';

export interface DuelState {
  difficulty: Difficulty;
  /** What happened to the most recent answer, so that the screen can say so. */
  lastAnswer: AnswerFeedback | null;
  phase: DuelPhase;
  player: Player;
  question: MathQuestion;
  scores: Record<Player, number>;
  /** Correct answers given by each player. */
  solved: Record<Player, number>;
}

export interface MathQuestion {
  answer: number;
  firstNumber: number;
  operation: Operation;
  secondNumber: number;
}

export type Operation = 'add' | 'divide' | 'multiply' | 'subtract';

/** Each player answers for this long, with as many questions as they can fit in. */
export const TURN_SECONDS = 30;

export const OPERATIONS_BY_DIFFICULTY: Record<Difficulty, readonly Operation[]> = {
  easy: ['add', 'subtract'],
  hard: ['add', 'subtract', 'multiply', 'divide'],
  medium: ['add', 'subtract', 'multiply'],
};

/** Harder operations pay more, so a player who attempts them is rewarded. */
export const POINTS_BY_OPERATION: Record<Operation, number> = {
  add: 1,
  divide: 3,
  multiply: 2,
  subtract: 1,
};

const LARGEST_SUM: Record<Difficulty, number> = { easy: 30, hard: 900, medium: 150 };
const LARGEST_FACTOR: Record<Difficulty, number> = { easy: 6, hard: 20, medium: 12 };

/** Applies the player's answer to the current question and moves on to a fresh one. */
export function answerQuestion(state: DuelState, rawAnswer: string): DuelState {
  if (state.phase !== 'playing') return state;
  const given = parseAnswer(rawAnswer);
  if (given === null) return state;

  const isCorrect = given === state.question.answer;
  const points = isCorrect ? POINTS_BY_OPERATION[state.question.operation] : 0;

  return {
    ...state,
    lastAnswer: { expected: state.question.answer, isCorrect, points },
    question: createQuestion(state.difficulty, state.question),
    scores: { ...state.scores, [state.player]: state.scores[state.player] + points },
    solved: { ...state.solved, [state.player]: state.solved[state.player] + (isCorrect ? 1 : 0) },
  };
}

export function createDuel(difficulty: Difficulty): DuelState {
  return {
    difficulty,
    lastAnswer: null,
    phase: 'handover',
    player: 1,
    question: createQuestion(difficulty),
    scores: { 1: 0, 2: 0 },
    solved: { 1: 0, 2: 0 },
  };
}

/**
 * A question whose answer is always a whole number that is not negative:
 * subtractions never go below zero and divisions always come out even.
 */
export function createQuestion(difficulty: Difficulty, previous?: MathQuestion): MathQuestion {
  const question = drawQuestion(difficulty);

  return previous && isSameQuestion(question, previous) ? drawQuestion(difficulty) : question;
}

/** Ends the current player's turn: the other player is up next, or the duel is over. */
export function endTurn(state: DuelState): DuelState {
  if (state.phase !== 'playing') return state;
  const next = { ...state, lastAnswer: null, question: createQuestion(state.difficulty) };
  if (state.player === 1) return { ...next, phase: 'handover', player: opponentOf(state.player) };

  return { ...next, phase: 'finished' };
}

/** Whole numbers only. Anything else is not an answer, so it costs the player nothing. */
export function parseAnswer(rawAnswer: string): null | number {
  const trimmed = rawAnswer.trim();

  return /^\d{1,9}$/.test(trimmed) ? Number(trimmed) : null;
}

export function startTurn(state: DuelState): DuelState {
  return state.phase === 'handover' ? { ...state, phase: 'playing' } : state;
}

/** Whoever has more points wins. A tie has no winner. */
export function winnerOf(state: DuelState): null | Player {
  if (state.scores[1] === state.scores[2]) return null;

  return state.scores[1] > state.scores[2] ? 1 : 2;
}

function drawQuestion(difficulty: Difficulty): MathQuestion {
  const operation = pick(OPERATIONS_BY_DIFFICULTY[difficulty]);
  const largestSum = LARGEST_SUM[difficulty];
  const largestFactor = LARGEST_FACTOR[difficulty];

  if (operation === 'add') {
    const firstNumber = randomInt(1, largestSum);
    const secondNumber = randomInt(1, largestSum);

    return { answer: firstNumber + secondNumber, firstNumber, operation, secondNumber };
  }

  if (operation === 'subtract') {
    const firstNumber = randomInt(2, largestSum + 1);
    const secondNumber = randomInt(1, firstNumber);

    return { answer: firstNumber - secondNumber, firstNumber, operation, secondNumber };
  }

  if (operation === 'multiply') {
    const firstNumber = randomInt(2, largestFactor + 1);
    const secondNumber = randomInt(2, largestFactor + 1);

    return { answer: firstNumber * secondNumber, firstNumber, operation, secondNumber };
  }

  const secondNumber = randomInt(2, largestFactor + 1);
  const answer = randomInt(2, largestFactor + 1);

  return { answer, firstNumber: secondNumber * answer, operation, secondNumber };
}

/** The same sum twice in a row looks like a glitch, so a repeat is drawn again once. */
function isSameQuestion(first: MathQuestion, second: MathQuestion): boolean {
  return (
    first.operation === second.operation &&
    first.firstNumber === second.firstNumber &&
    first.secondNumber === second.secondNumber
  );
}
