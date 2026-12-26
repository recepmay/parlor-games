import { describe, expect, it } from 'vitest';

import type { Difficulty } from '@/types/game';

import {
  advance,
  answerStatement,
  BASE_POINTS,
  buildRound,
  createRound,
  parseStatements,
  pointsFor,
  type RoundState,
  type Statement,
  STREAK_BONUS_LIMIT,
  STREAK_BONUS_POINTS,
} from './true-or-false.logic';

const statement = (isTrue: boolean, difficulty: Difficulty = 'easy', index = 0): Statement => ({
  difficulty,
  explanation: `why ${index}`,
  isTrue,
  statement: `statement ${difficulty} ${index} ${isTrue}`,
});

const POOL: Statement[] = (['easy', 'medium', 'hard'] as const).flatMap((difficulty) =>
  Array.from({ length: 6 }, (_, index) => statement(index % 2 === 0, difficulty, index))
);

const identity = <T>(items: readonly T[]): T[] => [...items];

/** A round whose statements are all true, so choosing `true` is always right. */
const roundOfTruths = (count = 4): RoundState =>
  createRound(Array.from({ length: count }, (_, index) => statement(true, 'easy', index)));

describe('pointsFor', () => {
  it('adds a point for every second left', () => {
    expect(pointsFor(1, 7)).toBe(BASE_POINTS + 7);
  });

  it('adds a bonus for each correct answer in a row after the first', () => {
    expect(pointsFor(2, 0)).toBe(BASE_POINTS + STREAK_BONUS_POINTS);
    expect(pointsFor(3, 0)).toBe(BASE_POINTS + 2 * STREAK_BONUS_POINTS);
  });

  it('stops growing the bonus at the cap', () => {
    expect(pointsFor(20, 0)).toBe(BASE_POINTS + STREAK_BONUS_LIMIT * STREAK_BONUS_POINTS);
  });
});

describe('buildRound', () => {
  it('picks the requested number of different statements', () => {
    const picked = buildRound(POOL, 'medium', 10);

    expect(picked).toHaveLength(10);
    expect(new Set(picked.map((entry) => entry.statement)).size).toBe(10);
  });

  it('prefers the chosen difficulty and fills up from the others', () => {
    const picked = buildRound(POOL, 'hard', 8, identity);

    expect(picked.filter((entry) => entry.difficulty === 'hard')).toHaveLength(6);
    expect(picked.filter((entry) => entry.difficulty === 'medium')).toHaveLength(2);
  });

  it('puts the statements in a different order from one round to the next', () => {
    const orders = new Set<string>();

    for (let round = 0; round < 12; round++) {
      orders.add(
        buildRound(POOL, 'easy', 6)
          .map((entry) => entry.statement)
          .join()
      );
    }

    expect(orders.size).toBeGreaterThan(1);
  });
});

describe('answering statements', () => {
  it('scores a correct answer and starts a streak', () => {
    const next = answerStatement(roundOfTruths(), true, 5);

    expect(next.lastAnswer).toEqual({ choice: true, isCorrect: true, points: BASE_POINTS + 5 });
    expect(next.score).toBe(BASE_POINTS + 5);
    expect(next.streak).toBe(1);
    expect(next.correctCount).toBe(1);
  });

  it('builds the streak across answers and keeps the best one when it breaks', () => {
    let state = roundOfTruths(5);
    state = advance(answerStatement(state, true, 0));
    state = advance(answerStatement(state, true, 0));
    state = advance(answerStatement(state, true, 0));
    expect(state.streak).toBe(3);

    state = advance(answerStatement(state, false, 0));
    expect(state.streak).toBe(0);
    expect(state.bestStreak).toBe(3);
  });

  it('scores nothing for a wrong answer and for running out of time', () => {
    const wrong = answerStatement(roundOfTruths(), false, 9);
    const late = answerStatement(roundOfTruths(), null, 0);

    expect(wrong.score).toBe(0);
    expect(wrong.lastAnswer?.isCorrect).toBe(false);
    expect(late.lastAnswer).toEqual({ choice: null, isCorrect: false, points: 0 });
  });

  it('accepts only one answer per statement', () => {
    const answered = answerStatement(roundOfTruths(), true, 5);

    expect(answerStatement(answered, true, 5)).toBe(answered);
  });

  it('finishes after the last statement', () => {
    let state = roundOfTruths(2);
    state = advance(answerStatement(state, true, 0));
    state = advance(answerStatement(state, true, 0));

    expect(state.phase).toBe('finished');
  });

  it('judges a false statement correct when the player says false', () => {
    const state = createRound([statement(false)]);

    expect(answerStatement(state, false, 0).lastAnswer?.isCorrect).toBe(true);
    expect(answerStatement(state, true, 0).lastAnswer?.isCorrect).toBe(false);
  });
});

describe('parseStatements', () => {
  it('keeps statements with a known difficulty only', () => {
    const valid = { difficulty: 'hard', explanation: 'x', isTrue: true, statement: 'y' };

    expect(parseStatements([valid, { ...valid, difficulty: 'extreme' }])).toEqual([valid]);
  });
});
