// @vitest-environment jsdom
import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { playOn, press, pressIfShown, sitAt, wait } from '@/libraries/utilities/testing/game-table';

import SteadyDart from './steady-dart';

afterEach(() => vi.restoreAllMocks());

describe('a match of Steady Dart', () => {
  it.each(['easy', 'hard'] as const)('is thrown to the end on %s', (difficulty) => {
    const onFinish = sitAt(SteadyDart, { difficulty });

    const result = playOn(
      onFinish,
      (turn) => {
        if (pressIfShown(/^(start|next|see)/i)) return;
        if (turn % 2 === 0) pressIfShown(/^lock/i);
        else fireEvent.keyDown(window, { code: 'Space', key: ' ' });
      },
      { pace: 700 }
    );

    expect(result.summary).toMatch(/^Final score: you \d, CPU \d$/);
  });

  it('is locked first sideways and then up and down', () => {
    sitAt(SteadyDart);
    press('Start');
    wait(300);
    press('Lock horizontal');
    wait(300);
    expect(screen.getByRole('button', { name: 'Lock vertical' })).toBeInTheDocument();
  });
});
