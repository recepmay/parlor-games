// @vitest-environment jsdom
import { fireEvent } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { playOn, sitAt, wait } from '@/libraries/utilities/testing/game-table';

import MazeEscape from './maze-escape';

afterEach(() => vi.restoreAllMocks());

describe('a game of Maze Escape', () => {
  it('ends when the time is up, but not while it is paused', () => {
    const onFinish = sitAt(MazeEscape, { difficulty: 'hard', frameMilliseconds: 80 });
    fireEvent.keyDown(window, { key: 'p' });
    wait(3_000);
    fireEvent.keyDown(window, { key: 'p' });
    const KEYS = ['ArrowRight', 'ArrowDown', 'ArrowUp', 'ArrowLeft'];

    const result = playOn(onFinish, (turn) => fireEvent.keyDown(window, { key: KEYS[turn % 4] }), {
      pace: 600,
      turns: 400,
    });

    expect(result).toMatchObject({ headline: 'Out of time', outcome: 'lose' });
  });
});
