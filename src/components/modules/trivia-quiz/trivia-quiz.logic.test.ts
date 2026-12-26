import { describe, expect, it, vi } from 'vitest';

import type { Difficulty } from '@/types/game';

import {
  advance,
  answerQuestion,
  BASE_POINTS,
  buildQuiz,
  createTrivia,
  parseQuestions,
  playerFor,
  type PreparedQuestion,
  QUESTIONS_PER_QUIZ,
  type TriviaCategory,
  type TriviaQuestion,
  winnerOf,
} from './trivia-quiz.logic';

const CATEGORIES: readonly TriviaCategory[] = ['science', 'geography'];
const TIERS: readonly Difficulty[] = ['easy', 'medium', 'hard'];

/** Four questions in every category and tier, so each one has a recognisable name. */
const QUESTION_SET: TriviaQuestion[] = CATEGORIES.flatMap((category) =>
  TIERS.flatMap((difficulty) =>
    Array.from({ length: 4 }, (_, index) => ({
      answer: 'right',
      category,
      difficulty,
      explanation: `${category} ${difficulty} ${index} explained`,
      question: `${category}-${difficulty}-${index}`,
      wrong: ['wrong one', 'wrong two', 'wrong three'],
    }))
  )
);

const identity = <T>(items: readonly T[]): T[] => [...items];

const prepared = (correctIndex = 1): PreparedQuestion => ({
  category: 'science',
  correctIndex,
  explanation: 'because',
  options: ['a', 'b', 'c', 'd'],
  prompt: 'Which one?',
});

const quiz = (mode: 'local' | 'solo', count = 3) =>
  createTrivia(
    Array.from({ length: count }, () => prepared()),
    mode
  );

describe('buildQuiz', () => {
  it('picks the requested number of different questions', () => {
    const picked = buildQuiz(QUESTION_SET, 'all', 'medium');

    expect(picked).toHaveLength(QUESTIONS_PER_QUIZ);
    expect(new Set(picked.map((question) => question.prompt)).size).toBe(QUESTIONS_PER_QUIZ);
  });

  it('keeps to the chosen category', () => {
    const picked = buildQuiz(QUESTION_SET, 'geography', 'easy');

    expect(picked.every((question) => question.category === 'geography')).toBe(true);
  });

  it('prefers the chosen difficulty and fills up from the neighbouring ones', () => {
    const picked = buildQuiz(QUESTION_SET, 'science', 'hard', 6, identity);

    expect(picked.filter((question) => question.prompt.includes('hard'))).toHaveLength(4);
    expect(picked.filter((question) => question.prompt.includes('medium'))).toHaveLength(2);
  });

  it('shuffles the questions and the options', () => {
    const values = [0.9, 0.1, 0.5, 0.3, 0.7];
    const sequence = vi.spyOn(Math, 'random').mockImplementation(() => values.shift() ?? 0.42);
    const first = buildQuiz(QUESTION_SET, 'all', 'medium').map((question) => question.prompt);
    sequence.mockRestore();
    const orders = new Set<string>([first.join()]);

    for (let round = 0; round < 10; round++) {
      orders.add(
        buildQuiz(QUESTION_SET, 'all', 'medium')
          .map((question) => question.prompt)
          .join()
      );
    }

    expect(orders.size).toBeGreaterThan(1);
  });

  it('puts the right answer among the options and records where it is', () => {
    for (const question of buildQuiz(QUESTION_SET, 'all', 'easy')) {
      expect(question.options).toHaveLength(4);
      expect(question.options[question.correctIndex]).toBe('right');
      expect(new Set(question.options).size).toBe(4);
    }
  });

  it('returns fewer questions when the set is small', () => {
    expect(buildQuiz(QUESTION_SET.slice(0, 3), 'all', 'easy')).toHaveLength(3);
  });
});

describe('playing a quiz', () => {
  it('scores a right answer with a bonus for the seconds left', () => {
    const next = answerQuestion(quiz('solo'), 1, 7);

    expect(next.lastAnswer).toEqual({ isCorrect: true, points: BASE_POINTS + 7, selectedIndex: 1 });
    expect(next.scores[1]).toBe(BASE_POINTS + 7);
    expect(next.correctAnswers[1]).toBe(1);
  });

  it('scores nothing for a wrong answer or for running out of time', () => {
    const wrong = answerQuestion(quiz('solo'), 2, 9);
    const late = answerQuestion(quiz('solo'), null, 0);

    expect(wrong.scores[1]).toBe(0);
    expect(wrong.lastAnswer?.isCorrect).toBe(false);
    expect(late.lastAnswer).toEqual({ isCorrect: false, points: 0, selectedIndex: null });
  });

  it('accepts only one answer per question', () => {
    const answered = answerQuestion(quiz('solo'), 1, 5);

    expect(answerQuestion(answered, 1, 5)).toBe(answered);
  });

  it('moves to the next question and finishes after the last one', () => {
    let state = quiz('solo', 2);
    state = advance(answerQuestion(state, 1, 5));
    expect(state.phase).toBe('asking');
    expect(state.questionIndex).toBe(1);
    expect(state.lastAnswer).toBeNull();

    state = advance(answerQuestion(state, 1, 5));
    expect(state.phase).toBe('finished');
  });

  it('does not move on before the question has been answered', () => {
    const state = quiz('solo');

    expect(advance(state)).toBe(state);
  });

  it('gives every question to player 1 when playing alone', () => {
    expect([0, 1, 2, 3].map((index) => playerFor(index, 'solo'))).toEqual([1, 1, 1, 1]);
  });

  it('alternates the players in a two-player quiz and keeps their scores apart', () => {
    let state = quiz('local', 4);
    state = advance(answerQuestion(state, 1, 5));
    state = advance(answerQuestion(state, 0, 5));
    state = advance(answerQuestion(state, 1, 2));

    expect([0, 1, 2, 3].map((index) => playerFor(index, 'local'))).toEqual([1, 2, 1, 2]);
    expect(state.scores).toEqual({ 1: BASE_POINTS * 2 + 5 + 2, 2: 0 });
    expect(state.correctAnswers).toEqual({ 1: 2, 2: 0 });
  });

  it('names the winner by score, or nobody on a tie', () => {
    const state = quiz('local');

    expect(winnerOf({ ...state, scores: { 1: 30, 2: 12 } })).toBe(1);
    expect(winnerOf({ ...state, scores: { 1: 12, 2: 30 } })).toBe(2);
    expect(winnerOf({ ...state, scores: { 1: 12, 2: 12 } })).toBeNull();
  });

  it('finishes straight away when there are no questions', () => {
    expect(createTrivia([], 'solo').phase).toBe('finished');
  });
});

describe('parseQuestions', () => {
  const valid = {
    answer: 'right',
    category: 'science',
    difficulty: 'easy',
    explanation: 'because',
    question: 'Which?',
    wrong: ['a', 'b', 'c'],
  };

  it('keeps well-formed questions', () => {
    expect(parseQuestions([valid])).toEqual([valid]);
  });

  it('drops questions with an unknown category or difficulty or the wrong number of options', () => {
    expect(
      parseQuestions([
        { ...valid, category: 'cooking' },
        { ...valid, difficulty: 'impossible' },
        { ...valid, wrong: ['a', 'b'] },
      ])
    ).toEqual([]);
  });
});
