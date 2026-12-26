// @vitest-environment jsdom
import { fireEvent } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { playOn, press, pressIfShown, sitAt } from '@/libraries/utilities/testing/game-table';
import { LOCAL_GAME_PROPS_STUB } from '@/types/game.stubs';

import PaddleDuel from './paddle-duel';

afterEach(() => vi.restoreAllMocks());

describe('a match of Paddle Duel', () => {
  it('is lost by hiding in the corner', () => {
    const onFinish = sitAt(PaddleDuel, { difficulty: 'hard' });
    press('Start');
    fireEvent.keyDown(window, { key: 'w' });
    const result = playOn(onFinish, () => pressIfShown(/^(serve|launch|start)/i), { pace: 1_000 });
    expect(result).toMatchObject({ outcome: 'lose' });
  });

  it('is played by two people on one keyboard', () => {
    const onFinish = sitAt(PaddleDuel, LOCAL_GAME_PROPS_STUB);
    press('Start');
    fireEvent.keyDown(window, { key: 's' });
    fireEvent.keyDown(window, { key: 'ArrowUp' });
    const result = playOn(onFinish, () => undefined, { pace: 1_000 });
    expect(result.summary).toMatch(/^Player 1 \d, Player 2 \d$/);
  });
});
