import { describe, expect, it } from 'vitest';

import { COUNTRIES } from '@/libraries/constants/game-data/countries';

import { buildQuestions, ROUND_COUNT } from './capitals.logic';

describe('capitals questions', () => {
  it('builds the requested number of distinct questions', () => {
    const questions = buildQuestions();
    expect(questions).toHaveLength(ROUND_COUNT);
    expect(new Set(questions.map((capitalQuestion) => capitalQuestion.country.code)).size).toBe(
      ROUND_COUNT
    );
  });

  it('puts the correct answer among four unique options', () => {
    for (let index = 0; index < 30; index++) {
      for (const capitalQuestion of buildQuestions()) {
        expect(capitalQuestion.options).toHaveLength(4);
        expect(capitalQuestion.options.map((country) => country.code)).toContain(
          capitalQuestion.country.code
        );

        const labels = capitalQuestion.options.map((country) =>
          capitalQuestion.direction === 'capitalOf' ? country.capital : country.name
        );

        expect(new Set(labels).size).toBe(4);
      }
    }
  });

  it('never asks about a capital shared by two countries', () => {
    const counts = new Map<string, number>();
    COUNTRIES.forEach((country) =>
      counts.set(country.capital, (counts.get(country.capital) ?? 0) + 1)
    );

    for (let index = 0; index < 40; index++) {
      buildQuestions().forEach((capitalQuestion) =>
        expect(counts.get(capitalQuestion.country.capital)).toBe(1)
      );
    }
  });
});
