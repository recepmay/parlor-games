// @vitest-environment jsdom
import { fireEvent } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { playOn, pressIfShown, sitAt } from '@/libraries/utilities/testing/game-table';

import FiveLetters from './five-letters';

afterEach(() => vi.restoreAllMocks());

const WORDS = ['crane', 'moist', 'fudgy', 'pluck', 'hedge', 'vivid', 'blank'];

describe('a match of Five Letters', () => {
  it('is typed on the keyboard and on the buttons', () => {
    const onFinish = sitAt(FiveLetters, { difficulty: 'hard' });

    const result = playOn(
      onFinish,
      (turn) => {
        if (pressIfShown(/^(next|see)/i)) return;
        const word = WORDS[turn % WORDS.length] ?? 'crane';

        if (turn % 2 === 0) {
          for (const letter of word) fireEvent.keyDown(window, { key: letter });
          fireEvent.keyDown(window, { key: 'Enter' });
        } else {
          for (const letter of word) pressIfShown(new RegExp(`^${letter}\\b`, 'i'));
          pressIfShown(/^enter/i);
        }
      },
      { pace: 1_800 }
    );

    expect(result.outcome).toMatch(/win|lose/);
  });

  it('refuses what is not a word', () => {
    sitAt(FiveLetters);
    for (const letter of 'zzzzz') fireEvent.keyDown(window, { key: letter });
    fireEvent.keyDown(window, { key: 'Enter' });
    expect(document.body.textContent).toContain("That isn't in the word list.");
    fireEvent.keyDown(window, { key: 'Backspace' });
  });
});
