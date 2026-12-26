// @vitest-environment jsdom
import { fireEvent } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { playOn, press, sitAt } from '@/libraries/utilities/testing/game-table';

import TapTheTiles from './tap-the-tiles';

afterEach(() => vi.restoreAllMocks());

describe('a run of Tap the Tiles', () => {
  it('ends at a wrong key', () => {
    const onFinish = sitAt(TapTheTiles);
    press('Start');

    const result = playOn(
      onFinish,
      () => ['d', 'f', 'j', 'k'].forEach((key) => fireEvent.keyDown(window, { key })),
      { pace: 300 }
    );

    expect(result.outcome).toBe('lose');
  });

  it('ends when a tile gets away', () => {
    const onFinish = sitAt(TapTheTiles);
    press('Start');
    expect(playOn(onFinish, () => undefined, { pace: 500 }).summary).toMatch(
      /^\d+ tiles?\. Best: \d+\.$/
    );
  });
});
