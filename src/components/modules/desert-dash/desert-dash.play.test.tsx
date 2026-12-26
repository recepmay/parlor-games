// @vitest-environment jsdom
import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { playOn, press, sitAt, wait } from '@/libraries/utilities/testing/game-table';

import DesertDash from './desert-dash';

afterEach(() => vi.restoreAllMocks());

describe('a run of Desert Dash', () => {
  it('ends at the first rock for somebody who never jumps', () => {
    const onFinish = sitAt(DesertDash);
    press('Start');
    expect(playOn(onFinish, () => undefined).outcome).toBe('lose');
  });

  it('goes on longer with jumps and ducks, by key and by button', () => {
    const onFinish = sitAt(DesertDash, { difficulty: 'veryEasy' });
    press('Start');

    const result = playOn(
      onFinish,
      (turn) => {
        const key = ['ArrowUp', 'ArrowDown', ' '][turn % 3];
        fireEvent.keyDown(window, { key });
        wait(100);
        fireEvent.keyUp(window, { key });
        const jump = screen.queryByRole('button', { name: 'Jump' });

        if (jump) {
          fireEvent.pointerDown(jump);
          fireEvent.pointerUp(jump);
        }
      },
      { pace: 700 }
    );

    expect(result.summary).toMatch(/^Score \d+\. Best: \d+\.$/);
  });
});
