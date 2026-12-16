import { describe, expect, it } from 'vitest';

import {
  buildProvinceOptions,
  buildQuestions,
  OPTION_COUNT,
  PROVINCES,
  provincesFor,
  ROUND_COUNT,
} from './plate-code.logic';

describe('plate code', () => {
  it('knows all 81 provinces with unique plate codes', () => {
    expect(PROVINCES).toHaveLength(81);
    expect(new Set(PROVINCES.map((province) => province.plate)).size).toBe(81);
  });

  it('widens the pool with the difficulty', () => {
    expect(provincesFor('easy').length).toBeLessThan(provincesFor('medium').length);
    expect(provincesFor('medium').length).toBeLessThan(provincesFor('hard').length);
  });

  it('asks a full round of distinct provinces, alternating question kinds', () => {
    const questions = buildQuestions('hard');

    expect(questions).toHaveLength(ROUND_COUNT);
    expect(new Set(questions.map((question) => question.province.plate)).size).toBe(ROUND_COUNT);
    expect(questions[0]?.kind).not.toBe(questions[1]?.kind);
  });

  it('offers the answer exactly once among distinct options', () => {
    const [answer] = PROVINCES;
    const options = buildProvinceOptions(answer!, PROVINCES);

    expect(options).toHaveLength(OPTION_COUNT);
    expect(options.filter((option) => option.plate === answer!.plate)).toHaveLength(1);
    expect(new Set(options.map((option) => option.plate)).size).toBe(OPTION_COUNT);
  });
});
