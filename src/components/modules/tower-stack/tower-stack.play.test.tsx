// @vitest-environment jsdom
import { fireEvent } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { playOn, press, pressIfShown, sitAt } from '@/libraries/utilities/testing/game-table';

import TowerStack from './tower-stack';

afterEach(() => vi.restoreAllMocks());

describe('a match of Tower Stack', () => {
  it('ends when a tower falls or reaches the top', () => {
    const onFinish = sitAt(TowerStack);
    press('Start');
    const result = playOn(onFinish, () => pressIfShown('Drop'), { pace: 900 });
    expect(result.summary).toMatch(/^Floors built: you \d+, CPU \d+$/);
  });

  it('is built with the space bar as well', () => {
    const onFinish = sitAt(TowerStack, { difficulty: 'hard', seed: 5 });
    press('Start');

    const result = playOn(onFinish, () => fireEvent.keyDown(window, { code: 'Space', key: ' ' }), {
      pace: 1_300,
    });

    expect(result.outcome).toMatch(/win|lose/);
  });
});
