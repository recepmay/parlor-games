// @vitest-environment jsdom
import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { press, sitAt, wait } from '@/libraries/utilities/testing/game-table';
import { LOCAL_GAME_PROPS_STUB } from '@/types/game.stubs';

import MazeRace from './maze-race';

afterEach(() => vi.restoreAllMocks());

const KEYS = ['w', 'ArrowUp', 'd', 'ArrowLeft', 's', 'ArrowDown', 'a', 'ArrowRight'];

describe('a match of Maze Race', () => {
  it('lets both runners look for the way', () => {
    const onFinish = sitAt(MazeRace, LOCAL_GAME_PROPS_STUB);
    fireEvent.click(screen.getByRole('radio', { name: /^Small/ }));
    press('Start');

    for (let turn = 0; turn < 400; turn++) {
      fireEvent.keyDown(window, { key: KEYS[Math.floor(Math.random() * KEYS.length)] });
      if (turn % 20 === 0) wait(60);
    }

    const upwards = screen.queryByRole('button', { name: 'Player 1 Up' });

    if (upwards) {
      fireEvent.pointerDown(upwards);
      wait(400);
      fireEvent.pointerUp(upwards);
    }

    expect(onFinish.mock.calls.length).toBeLessThanOrEqual(1);
    expect(screen.queryByRole('button', { name: 'Start' })).toBeNull();
  });
});
