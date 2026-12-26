// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';

import { playOn, pressIfShown, sitAt } from '@/libraries/utilities/testing/game-table';

import RockPaperScissors from './rock-paper-scissors';

afterEach(() => vi.restoreAllMocks());

describe('a match of Rock Paper Scissors', () => {
  it.each(['easy', 'medium', 'hard'] as const)(
    'is played to the end against the CPU on %s',
    (difficulty) => {
      const onFinish = sitAt(RockPaperScissors, { difficulty });

      const result = playOn(
        onFinish,
        (turn) =>
          pressIfShown(/^(next|see)/i) ||
          pressIfShown(['Rock', 'Paper', 'Scissors'][turn % 3] ?? 'Rock'),
        { pace: 1_000 }
      );

      expect(result.outcome).toMatch(/win|lose/);
    }
  );
});
