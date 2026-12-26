// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';

import { playOn, pressIfShown, sitAt } from '@/libraries/utilities/testing/game-table';

import PenaltyShootout from './penalty-shootout';

afterEach(() => vi.restoreAllMocks());

const CORNERS = [
  'Top left corner',
  'Bottom right corner',
  'Top right corner',
  'Bottom left corner',
];

describe('a match of Penalty Shootout', () => {
  it.each(['easy', 'hard'] as const)('is kicked to the end on %s', (difficulty) => {
    const onFinish = sitAt(PenaltyShootout, { difficulty });

    const result = playOn(onFinish, (turn) => pressIfShown(CORNERS[turn % CORNERS.length] ?? ''), {
      pace: 700,
      turns: 400,
    });

    expect(result.outcome).toMatch(/win|lose/);
    expect(result.summary).toMatch(/^Final score: you \d+, CPU \d+$/);
  });
});
