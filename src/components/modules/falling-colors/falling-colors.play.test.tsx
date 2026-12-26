// @vitest-environment jsdom
import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { playOn, press, sitAt, wait } from '@/libraries/utilities/testing/game-table';

import FallingColors from './falling-colors';

afterEach(() => vi.restoreAllMocks());

const KEYS = [
  'ArrowLeft',
  'ArrowUp',
  ' ',
  'ArrowRight',
  'ArrowRight',
  ' ',
  'ArrowDown',
  'ArrowLeft',
  'ArrowLeft',
  ' ',
];

describe('a run of Falling Colors', () => {
  it('is played with the keys until the stack reaches the top', () => {
    const onFinish = sitAt(FallingColors, { difficulty: 'hard' });
    press('Start');

    const result = playOn(
      onFinish,
      (turn) => {
        const key = KEYS[turn % KEYS.length];
        fireEvent.keyDown(window, { key });
        fireEvent.keyUp(window, { key });
      },
      { pace: 120, turns: 3_000 }
    );

    expect(result.summary).toMatch(/Your best is \d+\.$/);
  });

  it('is played with the buttons', () => {
    sitAt(FallingColors);
    press('Start');

    for (const name of ['Left', 'Turn', 'Right', 'Drop']) {
      press(name);
      wait(200);
    }

    expect(screen.getByText('Match three or more blocks of one colour.')).toBeInTheDocument();
  });
});
