// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';

import { playOn, pressIfShown, sitAt } from '@/libraries/utilities/testing/game-table';

import Mancala from './mancala';

afterEach(() => vi.restoreAllMocks());

describe('a match of Mancala', () => {
  it.each(['easy', 'medium', 'hard'] as const)(
    'is played to the end against the CPU on %s',
    (difficulty) => {
      const onFinish = sitAt(Mancala, { difficulty });

      const result = playOn(
        onFinish,
        () =>
          pressIfShown(/^Your pit \d, stones: [1-9]/) ||
          pressIfShown(/^(You|Player 1).* pit \d, stones: [1-9]/),
        { pace: 900 }
      );

      expect(result.summary).toMatch(/^Final stores: \d+ to \d+\.$/);
    }
  );
});
