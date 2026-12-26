// @vitest-environment jsdom
import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { playOn, sitAt } from '@/libraries/utilities/testing/game-table';

import NumberMerge from './number-merge';

afterEach(() => vi.restoreAllMocks());

const KEYS = ['ArrowLeft', 'ArrowDown', 'ArrowRight', 'ArrowUp'];
const score = () => Number(screen.getByText('You').nextElementSibling?.textContent);

describe('a match of Number Merge', () => {
  it('ends when no tile can move, or the target is reached', () => {
    const onFinish = sitAt(NumberMerge);

    const result = playOn(
      onFinish,
      (turn) => fireEvent.keyDown(window, { key: KEYS[turn % KEYS.length] }),
      { pace: 20, turns: 2_000 }
    );

    expect(result.summary).toMatch(/^(No moves left\. Best tile|You built the \d+ tile)/);
  });

  it('follows a swipe, but not a tap', () => {
    sitAt(NumberMerge);
    const board = screen.getByRole('img', { name: 'Number Merge board.' });
    const before = board.innerHTML;

    const swipe = (right: number, down: number) => {
      fireEvent.pointerDown(board, { clientX: 100, clientY: 100 });
      fireEvent.pointerUp(board, { clientX: 100 + right, clientY: 100 + down });
    };

    swipe(2, 1);
    expect(board.innerHTML).toBe(before);
    for (const [right, down] of [
      [80, 0],
      [0, 80],
      [-80, 0],
      [0, -80],
    ] as const)
      swipe(right, down);
    expect(board.innerHTML).not.toBe(before);
    expect(score()).toBeGreaterThanOrEqual(0);
  });
});
