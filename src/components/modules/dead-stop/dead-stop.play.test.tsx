// @vitest-environment jsdom
import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { playOn, pressIfShown, sitAt, wait } from '@/libraries/utilities/testing/game-table';

import DeadStop from './dead-stop';

afterEach(() => vi.restoreAllMocks());

describe('a match of Dead Stop', () => {
  it.each(['easy', 'medium', 'hard'] as const)('is played to the end on %s', (difficulty) => {
    const onFinish = sitAt(DeadStop, { difficulty });

    const result = playOn(
      onFinish,
      () => pressIfShown(/^(cut|drop)!$/i) || pressIfShown(/^(next|see)/i),
      { pace: 1_100 }
    );

    expect(result.summary).toMatch(/^Final score: you \d+, CPU \d+$/);
  });

  it('can be stopped with the space bar', () => {
    sitAt(DeadStop);
    wait(500);
    fireEvent.keyDown(window, { code: 'Space', key: ' ' });
    wait(1_500);
    expect(screen.getByRole('button', { name: /^next/i })).toBeInTheDocument();
  });
});
