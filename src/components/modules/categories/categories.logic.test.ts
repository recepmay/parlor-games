import { describe, expect, it } from 'vitest';

import {
  advance,
  BASE_POINTS,
  buildRounds,
  CATEGORY_IDS,
  type CategoryItems,
  checkAnswer,
  createCategories,
  exampleAnswers,
  giveUpRound,
  lettersFor,
  playerFor,
  ROUNDS_PER_GAME,
  submitAnswer,
  winnerOf,
} from './categories.logic';

const ITEMS: CategoryItems = {
  animals: [
    'ant',
    'ape',
    'antelope',
    'bear',
    'bee',
    'bat',
    'cat',
    'camel',
    'cow',
    'dog',
    'duck',
    'deer',
  ],
  countries: [
    'Austria',
    'Algeria',
    'Angola',
    'Brazil',
    'Belgium',
    'Bolivia',
    'Chad',
    'Chile',
    'China',
    'Denmark',
    'Dominica',
    'Djibouti',
  ],
  food: [
    'apple',
    'apricot',
    'avocado',
    'bread',
    'butter',
    'banana',
    'cake',
    'carrot',
    'cheese',
    'dates',
    'donut',
    'dill',
  ],
  professions: [
    'actor',
    'architect',
    'artist',
    'baker',
    'banker',
    'barber',
    'chef',
    'cook',
    'coach',
    'dentist',
    'diver',
    'driver',
  ],
  sports: [
    'archery',
    'athletics',
    'angling',
    'boxing',
    'bowling',
    'baseball',
    'cycling',
    'curling',
    'cricket',
    'darts',
    'diving',
    'discus',
  ],
};

const identity = <T>(items: readonly T[]): T[] => [...items];

const roundOne = { categoryId: 'animals', letter: 'B' } as const;

const twoRounds = (mode: 'local' | 'solo') =>
  createCategories([roundOne, { categoryId: 'food', letter: 'C' }], mode);

describe('lettersFor', () => {
  it('leaves out a letter that only a few rare words of a long list start with', () => {
    const common = Array.from({ length: 497 }, (_, position) => `a${position}`);

    expect(lettersFor([...common, 'xerus', 'xenops', 'xantus'])).toEqual(['A']);
  });

  it('keeps letters with at least three answers', () => {
    expect(lettersFor(['ant', 'ape', 'axe', 'bee', 'bat'])).toEqual(['A']);
  });

  it('ignores spaces, case and accents', () => {
    expect(lettersFor(['Ábc', 'abd', ' abe'])).toEqual(['A']);
  });
});

describe('buildRounds', () => {
  it('builds the requested number of rounds', () => {
    expect(buildRounds(ITEMS)).toHaveLength(ROUNDS_PER_GAME);
  });

  it('never repeats a category and letter pair', () => {
    const rounds = buildRounds(ITEMS, 12);
    const pairs = rounds.map((round) => `${round.categoryId}-${round.letter}`);

    expect(new Set(pairs).size).toBe(pairs.length);
  });

  it('only uses letters that the category has enough answers for', () => {
    for (let game = 0; game < 20; game++) {
      for (const round of buildRounds(ITEMS)) {
        expect(lettersFor(ITEMS[round.categoryId])).toContain(round.letter);
      }
    }
  });

  it('spreads the rounds over the categories', () => {
    const rounds = buildRounds(ITEMS, CATEGORY_IDS.length, identity);

    expect(new Set(rounds.map((round) => round.categoryId)).size).toBe(CATEGORY_IDS.length);
  });

  it('comes out in a different order from one game to the next', () => {
    const orders = new Set<string>();

    for (let game = 0; game < 12; game++) {
      orders.add(
        buildRounds(ITEMS)
          .map((round) => `${round.categoryId}${round.letter}`)
          .join()
      );
    }

    expect(orders.size).toBeGreaterThan(1);
  });

  it('stops early when the data cannot fill every round', () => {
    expect(
      buildRounds({ ...ITEMS, animals: [], countries: [], food: [], professions: [] }, 50)
    ).toHaveLength(4);
  });
});

describe('checkAnswer', () => {
  it('forgives a plural and one wrong letter in a longer word, but not in a short one', () => {
    const items = { ...ITEMS, food: ['cherry', 'corn', 'cucumber'] };
    const round = { categoryId: 'food', letter: 'C' } as const;

    expect(checkAnswer(round, 'Cherries', items)).toBe('ok');
    expect(checkAnswer(round, 'cucmber', items)).toBe('ok');
    expect(checkAnswer(round, 'corm', items)).toBe('unknown');
  });

  it('accepts a known answer with the right letter, ignoring case and spaces', () => {
    expect(checkAnswer(roundOne, '  Bear ', ITEMS)).toBe('ok');
    expect(checkAnswer(roundOne, 'BEES', ITEMS)).toBe('ok');
  });

  it('rejects an answer that starts with another letter', () => {
    expect(checkAnswer(roundOne, 'cat', ITEMS)).toBe('wrong-letter');
  });

  it('rejects an answer that is not in the data', () => {
    expect(checkAnswer(roundOne, 'banshee', ITEMS)).toBe('unknown');
  });

  it('rejects empty answers', () => {
    expect(checkAnswer(roundOne, '   ', ITEMS)).toBe('empty');
  });
});

describe('playing', () => {
  it('scores a valid answer with a bonus for the seconds left', () => {
    const { check, state } = submitAnswer(twoRounds('solo'), 'bear', 9, ITEMS);

    expect(check).toBe('ok');
    expect(state.phase).toBe('answered');
    expect(state.scores[1]).toBe(BASE_POINTS + 9);
    expect(state.lastAnswer).toEqual({ answer: 'bear', kind: 'valid', points: BASE_POINTS + 9 });
  });

  it('leaves the round open after a wrong answer so the player can try again', () => {
    const state = twoRounds('solo');

    const attempt = submitAnswer(state, 'cat', 9, ITEMS);

    expect(attempt.check).toBe('wrong-letter');
    expect(attempt.state).toBe(state);
  });

  it('ends a round without points when the player passes or time runs out', () => {
    expect(giveUpRound(twoRounds('solo'), 'timeout').lastAnswer).toEqual({
      kind: 'timeout',
      points: 0,
    });
    expect(giveUpRound(twoRounds('solo'), 'passed').lastAnswer).toEqual({
      kind: 'passed',
      points: 0,
    });
  });

  it('accepts only one result per round', () => {
    const answered = giveUpRound(twoRounds('solo'), 'passed');

    expect(giveUpRound(answered, 'timeout')).toBe(answered);
    expect(submitAnswer(answered, 'bear', 5, ITEMS).state).toBe(answered);
  });

  it('moves on and finishes after the last round', () => {
    let state = advance(giveUpRound(twoRounds('solo'), 'passed'));
    expect(state.phase).toBe('asking');
    expect(state.roundIndex).toBe(1);

    state = advance(giveUpRound(state, 'passed'));
    expect(state.phase).toBe('finished');
  });

  it('alternates the players in a two-player game and keeps the scores apart', () => {
    let state = twoRounds('local');
    state = advance(submitAnswer(state, 'bear', 5, ITEMS).state);
    state = submitAnswer(state, 'cake', 3, ITEMS).state;

    expect([0, 1, 2, 3].map((round) => playerFor(round, 'local'))).toEqual([1, 2, 1, 2]);
    expect(state.scores).toEqual({ 1: BASE_POINTS + 5, 2: BASE_POINTS + 3 });
    expect(state.validAnswers).toEqual({ 1: 1, 2: 1 });
  });

  it('names the player with more points the winner', () => {
    const base = twoRounds('local');

    expect(winnerOf({ ...base, scores: { 1: 20, 2: 10 } })).toBe(1);
    expect(winnerOf({ ...base, scores: { 1: 10, 2: 20 } })).toBe(2);
    expect(winnerOf({ ...base, scores: { 1: 10, 2: 10 } })).toBeNull();
  });
});

describe('exampleAnswers', () => {
  it('lists accepted answers that start with the letter', () => {
    expect(exampleAnswers(roundOne, ITEMS)).toEqual(['bear', 'bee']);
  });
});
