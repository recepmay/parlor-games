// @vitest-environment jsdom
import { fireEvent } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { playOn, press, sitAt } from '@/libraries/utilities/testing/game-table';

import ColorGates from './color-gates';

afterEach(() => vi.restoreAllMocks());

describe('a run of Color Gates', () => {
  it('ends when the ball falls', () => {
    const onFinish = sitAt(ColorGates);
    press('Start');
    expect(playOn(onFinish, () => undefined, { pace: 300 }).outcome).toBe('lose');
  });

  it('ends at a gate of another colour, or at the goal', () => {
    const onFinish = sitAt(ColorGates, { difficulty: 'veryEasy' });
    press('Start');
    const result = playOn(onFinish, () => fireEvent.keyDown(window, { key: ' ' }), { pace: 420 });
    expect(result.summary).toMatch(/^Passed \d+\. Best: \d+\.$/);
  });
});
