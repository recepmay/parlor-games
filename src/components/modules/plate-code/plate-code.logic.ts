import type { Difficulty } from '@/types/game';

import provincesData from '@/libraries/constants/turkey-provinces.json';
import { drawFresh } from '@/libraries/utilities/fresh-picks';
import { sample, shuffle } from '@/libraries/utilities/random';

export interface PlateQuestion {
  kind: PlateQuestionKind;
  province: Province;
}

export type PlateQuestionKind = 'code-of-province' | 'province-of-code';

export interface Province {
  name: string;
  plate: number;
}

export const ROUND_COUNT = 10;
export const OPTION_COUNT = 4;

export const PROVINCES: readonly Province[] = provincesData.provinces.map(({ name, plate }) => ({
  name,
  plate,
}));

/** The provinces most people can place by plate code: big cities and famous coastal ones. */
const FAMILIAR_PLATES: ReadonlySet<number> = new Set([
  1, 6, 7, 9, 10, 16, 20, 21, 25, 26, 27, 31, 33, 34, 35, 41, 42, 48, 55, 61,
]);

/** The correct province plus distractors, shuffled. Distractors are never the answer itself. */
export function buildProvinceOptions(answer: Province, pool: readonly Province[]): Province[] {
  const distractors = sample(
    pool.filter((province) => province.plate !== answer.plate),
    OPTION_COUNT - 1
  );
  return shuffle([answer, ...distractors]);
}

/** Builds the round list, alternating between the two question kinds. */
export function buildQuestions(difficulty: Difficulty): PlateQuestion[] {
  return drawFresh(
    { keyOf: (province) => String(province.plate), scope: `plate-code-${difficulty}` },
    provincesFor(difficulty),
    ROUND_COUNT
  ).map((province, index) => ({
    kind: index % 2 === 0 ? 'province-of-code' : 'code-of-province',
    province,
  }));
}

/** Easy draws from familiar plates, medium from the first 40 plus familiar ones, hard from all 81. */
export function provincesFor(difficulty: Difficulty): readonly Province[] {
  if (difficulty === 'easy')
    return PROVINCES.filter((province) => FAMILIAR_PLATES.has(province.plate));
  if (difficulty === 'medium') {
    return PROVINCES.filter(
      (province) => province.plate <= 40 || FAMILIAR_PLATES.has(province.plate)
    );
  }
  return PROVINCES;
}
