// @vitest-environment jsdom
import { fireEvent } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { playOn, press, sitAt, wait } from '@/libraries/utilities/testing/game-table';

import SaucerStorm from './saucer-storm';

afterEach(() => vi.restoreAllMocks());

describe('a run of Saucer Storm', () => {
  it('ends when the saucers get through', () => {
    const onFinish = sitAt(SaucerStorm, { difficulty: 'veryHard' });
    press('Start');
    const result = playOn(onFinish, () => undefined, { pace: 1_000, turns: 400 });
    expect(result.summary).toMatch(/^Reached wave 1 with 0 points/);
  });

  it('scores by shooting while moving from side to side', () => {
    const onFinish = sitAt(SaucerStorm);
    press('Start');

    const result = playOn(
      onFinish,
      (turn) => {
        const key = turn % 6 < 3 ? 'ArrowLeft' : 'ArrowRight';
        fireEvent.keyDown(window, { key: ' ' });
        fireEvent.keyDown(window, { key });
        wait(150);
        fireEvent.keyUp(window, { key });
        fireEvent.keyUp(window, { key: ' ' });
      },
      { pace: 60, turns: 1_500 }
    );

    expect(result.summary).not.toContain(' 0 points');
  });
});
