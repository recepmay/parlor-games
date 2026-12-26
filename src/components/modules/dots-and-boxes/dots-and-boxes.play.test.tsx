// @vitest-environment jsdom
import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { playOn, sitAt } from '@/libraries/utilities/testing/game-table';
import { LOCAL_GAME_PROPS_STUB } from '@/types/game.stubs';

import DotsAndBoxes from './dots-and-boxes';

afterEach(() => vi.restoreAllMocks());

const open = () =>
  screen
    .queryAllByRole('button', { name: /^Line between dots/ })
    .filter(
      (line) =>
        !line.hasAttribute('disabled') && !line.getAttribute('aria-label')?.includes('drawn by')
    );

describe('a match of Dots and Boxes', () => {
  it.each(['easy', 'medium', 'hard'] as const)(
    'is drawn to the end against the CPU on %s',
    (difficulty) => {
      const onFinish = sitAt(DotsAndBoxes, { difficulty });

      const result = playOn(
        onFinish,
        () => {
          const [line] = open();
          if (line) fireEvent.click(line);
        },
        { pace: 700 }
      );

      expect(result.summary).toMatch(/^You \d+, CPU \d+$/);
    }
  );

  it('is drawn by two people', () => {
    const onFinish = sitAt(DotsAndBoxes, LOCAL_GAME_PROPS_STUB);

    const result = playOn(
      onFinish,
      () => {
        const [line] = open();
        if (line) fireEvent.click(line);
      },
      { pace: 200 }
    );

    expect(result.summary).toMatch(/^Player 1 \d+, Player 2 \d+$/);
  });
});
