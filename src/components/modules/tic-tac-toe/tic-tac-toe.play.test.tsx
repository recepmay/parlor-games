// @vitest-environment jsdom
import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { playOn, pressIfShown, sitAt } from '@/libraries/utilities/testing/game-table';

import TicTacToe from './tic-tac-toe';

afterEach(() => vi.restoreAllMocks());

const free = () =>
  screen
    .queryAllByRole('button')
    .filter(
      (cell) =>
        /empty|free/i.test(cell.getAttribute('aria-label') ?? '') && !cell.hasAttribute('disabled')
    );

describe('a match of Tic-Tac-Toe', () => {
  it.each(['easy', 'medium', 'hard'] as const)(
    'is played to the end against the CPU on %s',
    (difficulty) => {
      const onFinish = sitAt(TicTacToe, { difficulty });

      const result = playOn(
        onFinish,
        (turn) => {
          if (pressIfShown(/^(next|see)/i)) return;
          const cells = free();
          const cell = cells[turn % Math.max(1, cells.length)];
          if (cell) fireEvent.click(cell);
        },
        { pace: 700 }
      );

      expect(result.summary).toMatch(/^Final score: you \d, CPU \d$/);
    }
  );
});
