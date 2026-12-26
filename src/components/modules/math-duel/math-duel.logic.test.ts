import { describe, expect, it } from 'vitest';

import {
  answerQuestion,
  createDuel,
  createQuestion,
  type DuelState,
  endTurn,
  OPERATIONS_BY_DIFFICULTY,
  parseAnswer,
  POINTS_BY_OPERATION,
  startTurn,
  winnerOf,
} from './math-duel.logic';

const withQuestion = (state: DuelState, question: DuelState['question']): DuelState => ({
  ...state,
  question,
});

const multiplication = {
  answer: 56,
  firstNumber: 7,
  operation: 'multiply',
  secondNumber: 8,
} as const;

const addition = { answer: 9, firstNumber: 4, operation: 'add', secondNumber: 5 } as const;

describe('createQuestion', () => {
  it('only uses the operations of the difficulty', () => {
    for (const difficulty of ['easy', 'medium', 'hard'] as const) {
      for (let round = 0; round < 200; round++) {
        expect(OPERATIONS_BY_DIFFICULTY[difficulty]).toContain(
          createQuestion(difficulty).operation
        );
      }
    }
  });

  it('includes all four operations on hard', () => {
    const seen = new Set<string>();
    for (let round = 0; round < 500; round++) seen.add(createQuestion('hard').operation);

    expect([...seen].sort()).toEqual(['add', 'divide', 'multiply', 'subtract']);
  });

  it('always has a correct whole-number answer that is not negative', () => {
    for (const difficulty of ['easy', 'medium', 'hard'] as const) {
      for (let round = 0; round < 500; round++) {
        const { answer, firstNumber, operation, secondNumber } = createQuestion(difficulty);

        const expected = {
          add: firstNumber + secondNumber,
          divide: firstNumber / secondNumber,
          multiply: firstNumber * secondNumber,
          subtract: firstNumber - secondNumber,
        }[operation];

        expect(answer).toBe(expected);
        expect(Number.isInteger(answer)).toBe(true);
        expect(answer).toBeGreaterThanOrEqual(0);
      }
    }
  });
});

describe('a duel', () => {
  it('starts with player 1 waiting to begin and nobody ahead', () => {
    const duel = createDuel('medium');

    expect(duel.phase).toBe('handover');
    expect(duel.player).toBe(1);
    expect(duel.scores).toEqual({ 1: 0, 2: 0 });
  });

  it('only accepts answers while a turn is being played', () => {
    const duel = withQuestion(createDuel('medium'), addition);

    expect(answerQuestion(duel, '9')).toBe(duel);
  });

  it('awards the points of the operation for a correct answer', () => {
    const duel = withQuestion(startTurn(createDuel('hard')), multiplication);

    const next = answerQuestion(duel, '56');

    expect(next.scores[1]).toBe(POINTS_BY_OPERATION.multiply);
    expect(next.solved[1]).toBe(1);
    expect(next.lastAnswer).toEqual({ expected: 56, isCorrect: true, points: 2 });
  });

  it('awards nothing for a wrong answer and moves on to a new question', () => {
    const duel = withQuestion(startTurn(createDuel('hard')), multiplication);

    const next = answerQuestion(duel, '55');

    expect(next.scores[1]).toBe(0);
    expect(next.lastAnswer).toEqual({ expected: 56, isCorrect: false, points: 0 });
    expect(next.question).not.toBe(duel.question);
  });

  it('ignores text that is not a number', () => {
    const duel = withQuestion(startTurn(createDuel('easy')), addition);

    expect(answerQuestion(duel, 'nine')).toBe(duel);
    expect(answerQuestion(duel, '')).toBe(duel);
  });

  it('passes the device to player 2, then finishes after their turn', () => {
    const first = endTurn(startTurn(createDuel('easy')));
    expect(first.phase).toBe('handover');
    expect(first.player).toBe(2);

    const second = endTurn(startTurn(first));
    expect(second.phase).toBe('finished');
  });

  it('keeps each player score separate', () => {
    let duel = withQuestion(startTurn(createDuel('easy')), addition);
    duel = answerQuestion(duel, '9');
    duel = endTurn(duel);
    duel = withQuestion(startTurn(duel), addition);
    duel = answerQuestion(duel, '1');

    expect(duel.scores).toEqual({ 1: 1, 2: 0 });
  });

  it('names the player with more points as the winner, or nobody on a tie', () => {
    const base = createDuel('easy');

    expect(winnerOf({ ...base, scores: { 1: 5, 2: 3 } })).toBe(1);
    expect(winnerOf({ ...base, scores: { 1: 2, 2: 3 } })).toBe(2);
    expect(winnerOf({ ...base, scores: { 1: 4, 2: 4 } })).toBeNull();
  });
});

describe('parseAnswer', () => {
  it('accepts whole numbers and rejects everything else', () => {
    expect(parseAnswer(' 12 ')).toBe(12);
    expect(parseAnswer('-3')).toBeNull();
    expect(parseAnswer('1.5')).toBeNull();
    expect(parseAnswer('x')).toBeNull();
  });
});
