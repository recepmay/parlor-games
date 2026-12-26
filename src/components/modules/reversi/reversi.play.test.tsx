// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';

import { playOn, pressIfShown, sitAt } from '@/libraries/utilities/testing/game-table';

import Reversi from './reversi';

afterEach(() => vi.restoreAllMocks());

describe('a match of Reversi', () => {
  it.each(['easy', 'medium'] as const)(
    'is played to the end against the CPU on %s',
    (difficulty) => {
      const onFinish = sitAt(Reversi, { difficulty });
      expect(playOn(onFinish, () => pressIfShown(/legal move$/), { pace: 900 }).summary).toMatch(
        /^Black \d+, White \d+$/
      );
    }
  );
});
