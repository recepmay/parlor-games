// @vitest-environment jsdom
import { fireEvent } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { playOn, pressIfShown, sitAt } from '@/libraries/utilities/testing/game-table';

import Hangman from './hangman';

afterEach(() => vi.restoreAllMocks());

describe('a match of Hangman', () => {
  it.each(['veryEasy', 'medium', 'veryHard'] as const)(
    'is guessed letter by letter on %s',
    (difficulty) => {
      const onFinish = sitAt(Hangman, { difficulty });

      const result = playOn(onFinish, (turn) => {
        const letter = 'etaoinshrdlcumwfgypbvkjxqz'[turn] ?? 'e';
        if (turn % 2 === 0) fireEvent.keyDown(window, { key: letter });
        else pressIfShown(new RegExp(`^${letter}$`, 'i'));
      });

      expect(result.summary).toMatch(/^The word was \w+\.$/);
    }
  );
});
