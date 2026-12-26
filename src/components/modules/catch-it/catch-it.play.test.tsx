// @vitest-environment jsdom
import { fireEvent } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { playOn, press, sitAt, wait } from '@/libraries/utilities/testing/game-table';

import CatchIt from './catch-it';

afterEach(() => vi.restoreAllMocks());

describe('a run of Catch It', () => {
  it('catches something by moving about, until the lives are gone', () => {
    const onFinish = sitAt(CatchIt, { difficulty: 'veryHard' });
    press('Start');

    const result = playOn(
      onFinish,
      (turn) => {
        const key = turn % 2 === 0 ? 'ArrowLeft' : 'd';
        fireEvent.keyDown(window, { key });
        wait(500);
        fireEvent.keyUp(window, { key });
      },
      { pace: 100 }
    );

    expect(result.summary).toMatch(/^You scored \d+\. Your best is \d+\.$/);
  });
});
