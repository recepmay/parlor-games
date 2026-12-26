import { describe, expect, it } from 'vitest';

import { BRANDS } from '@/libraries/constants/game-data/brands';

import { buildBrandQuestions, OPTION_COUNT, ROUND_COUNT } from './brand-quiz.logic';

describe('brand quiz', () => {
  it('has enough brands in every sector to build four options', () => {
    const sectors = new Set(BRANDS.map((brand) => brand.sector));

    sectors.forEach((sector) => {
      expect(BRANDS.filter((brand) => brand.sector === sector).length).toBeGreaterThanOrEqual(
        OPTION_COUNT
      );
    });
  });

  it('never gives a clue that contains the brand name', () => {
    BRANDS.forEach((brand) => {
      expect(brand.clue.toLowerCase()).not.toContain(brand.name.toLowerCase());
    });
  });

  it.each(['easy', 'medium', 'hard'] as const)(
    'builds %s rounds with the answer once among the options',
    (level) => {
      const questions = buildBrandQuestions(level);

      expect(questions).toHaveLength(ROUND_COUNT);
      questions.forEach(({ brand, options }) => {
        expect(options).toHaveLength(OPTION_COUNT);
        expect(options.filter((option) => option.name === brand.name)).toHaveLength(1);
      });
    }
  );
});
