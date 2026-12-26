// @vitest-environment jsdom
import { fireEvent } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { playOn, press, pressIfShown, sitAt, wait } from '@/libraries/utilities/testing/game-table';

import BusyCrossing from './busy-crossing';

afterEach(() => vi.restoreAllMocks());

describe('a run of Busy Crossing', () => {
  it('goes forward until something goes wrong or the goal is reached', () => {
    const onFinish = sitAt(BusyCrossing, { difficulty: 'veryEasy' });
    press('Start');

    const result = playOn(
      onFinish,
      (turn) => fireEvent.keyDown(window, { key: turn % 9 === 8 ? 'ArrowLeft' : 'w' }),
      { pace: 300 }
    );

    expect(result.summary).toMatch(/^\d+ rows?\. Best: \d+\.$/);
  });

  it('is played with the buttons', () => {
    sitAt(BusyCrossing);
    press('Start');

    for (const name of ['Forward', 'Left', 'Right', 'Back']) {
      pressIfShown(name);
      wait(120);
    }

    expect(document.querySelector('canvas')).toBeInTheDocument();
  });
});
