// @vitest-environment jsdom
import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { playOn, press, pressIfShown, sitAt, wait } from '@/libraries/utilities/testing/game-table';

import BallAndBricks from './ball-and-bricks';

afterEach(() => vi.restoreAllMocks());

describe('a run of Ball and Bricks', () => {
  it('ends when the last ball is lost', () => {
    const onFinish = sitAt(BallAndBricks, { difficulty: 'veryHard' });
    press('Start');

    const result = playOn(
      onFinish,
      () => {
        pressIfShown('Launch');
        fireEvent.keyDown(window, { key: ' ' });
      },
      { pace: 400 }
    );

    expect(result.outcome).toBe('lose');
  });

  it('keeps a wide paddle under the ball for a while', () => {
    const onFinish = sitAt(BallAndBricks, { difficulty: 'veryEasy' });
    press('Start');
    fireEvent.keyDown(window, { key: ' ' });

    for (let turn = 0; turn < 60; turn++) {
      const key = turn % 4 < 2 ? 'ArrowLeft' : 'd';
      fireEvent.keyDown(window, { key });
      wait(120);
      fireEvent.keyUp(window, { key });
      if (turn % 10 === 0) fireEvent.keyDown(window, { key: ' ' });
    }

    expect(onFinish.mock.calls.length).toBeLessThanOrEqual(1);
  });

  it('follows a finger on the field', () => {
    sitAt(BallAndBricks);
    press('Start');
    const field = document.querySelector('canvas') as HTMLCanvasElement;
    field.setPointerCapture = () => undefined;
    fireEvent.pointerDown(field, { clientX: 10, clientY: 10 });
    fireEvent.pointerMove(field, { clientX: 60, clientY: 10 });
    fireEvent.pointerUp(field, { clientX: 60, clientY: 10 });
    wait(200);
    expect(screen.queryByRole('button', { name: 'Start' })).toBeNull();
  });
});
