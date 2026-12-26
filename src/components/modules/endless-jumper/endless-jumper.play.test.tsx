// @vitest-environment jsdom
import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { playOn, press, sitAt, wait } from '@/libraries/utilities/testing/game-table';

import EndlessJumper from './endless-jumper';

afterEach(() => vi.restoreAllMocks());

describe('a run of Endless Jumper', () => {
  it('ends with a fall', () => {
    const onFinish = sitAt(EndlessJumper, { difficulty: 'veryHard' });
    press('Start');

    const result = playOn(
      onFinish,
      (turn) => {
        const key = turn % 5 < 3 ? 'ArrowRight' : 'a';
        fireEvent.keyDown(window, { key });
        wait(400);
        fireEvent.keyUp(window, { key });
      },
      { pace: 120 }
    );

    expect(result.summary).toMatch(/^You climbed \d+\. Your best is \d+\.$/);
  });

  it('is steered by holding a side of the field', () => {
    sitAt(EndlessJumper);
    press('Start');
    const field = document.querySelector('canvas') as HTMLCanvasElement;
    field.getBoundingClientRect = () => ({ height: 480, left: 0, top: 0, width: 300 }) as DOMRect;

    for (const clientX of [10, 290]) {
      fireEvent.pointerDown(field, { clientX, clientY: 10 });
      wait(300);
      fireEvent.pointerUp(field);
    }

    expect(screen.queryByRole('button', { name: 'Start' })).toBeNull();
  });
});
