import type { Brand } from '@/libraries/constants/game-data/brands';
import type { Difficulty } from '@/types/game';

import { BRANDS } from '@/libraries/constants/game-data/brands';
import { sampleForLevel } from '@/libraries/utilities/game/levels';
import { sample, shuffle } from '@/libraries/utilities/game/random';

export const ROUND_COUNT = 10;
export const OPTION_COUNT = 4;

export interface BrandQuestion {
  brand: Brand;
  options: Brand[];
}

/** Distractors share the brand's sector, so the clue is what decides, not the category. */
export function buildBrandQuestions(difficulty: Difficulty): BrandQuestion[] {
  return sampleForLevel(BRANDS, ROUND_COUNT, difficulty, {
    keyOf: (brand) => brand.name,
    scope: 'brand-quiz',
  }).map((brand) => {
    const sameSector = BRANDS.filter(
      (other) => other.sector === brand.sector && other.name !== brand.name
    );

    return { brand, options: shuffle([brand, ...sample(sameSector, OPTION_COUNT - 1)]) };
  });
}
