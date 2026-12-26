// @vitest-environment jsdom
import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { playOn, press, sitAt } from '@/libraries/utilities/testing/game-table';

import TerritoryCapture from './territory-capture';

afterEach(() => vi.restoreAllMocks());

const choose = (turn: number) => {
  const cells = screen
    .queryAllByRole('button', { name: /^Row \d+, column \d+/ })
    .filter(
      (cell) => !cell.hasAttribute('disabled') && cell.getAttribute('aria-disabled') !== 'true'
    );

  const cell = cells[(turn * 5) % Math.max(1, cells.length)];
  if (cell) fireEvent.click(cell);
};

describe('a match of Territory Capture', () => {
  it.each(['easy', 'medium', 'hard'] as const)(
    'is played to the end against the CPU on %s',
    (difficulty) => {
      const onFinish = sitAt(TerritoryCapture, { difficulty });
      press('Start game');
      expect(playOn(onFinish, choose, { pace: 700, turns: 500 }).summary).toMatch(
        /Final cells: \d+ to \d+\.$/
      );
    }
  );
});
