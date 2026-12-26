// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';

import { playOn, press, pressIfShown, sitAt } from '@/libraries/utilities/testing/game-table';

import Nim from './nim';

afterEach(() => vi.restoreAllMocks());

describe('a match of Nim', () => {
  it.each(['easy', 'medium', 'hard'] as const)(
    'is played to the end against the CPU on %s',
    (difficulty) => {
      const onFinish = sitAt(Nim, { difficulty });
      press('Start game');

      const result = playOn(
        onFinish,
        (turn) => {
          if (turn % 2 === 0) pressIfShown(/^Pile \d: take 1$/);
          else pressIfShown(/^take \d/i);
        },
        { pace: 900 }
      );

      expect(result.summary).toMatch(/took the last object\.$/);
    }
  );
});
