// @vitest-environment jsdom
import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { playOn, press, pressIfShown, sitAt } from '@/libraries/utilities/testing/game-table';

import HiddenCode from './hidden-code';

afterEach(() => vi.restoreAllMocks());

describe('a game of Hidden Code', () => {
  it('ends when the attempts are gone', () => {
    const onFinish = sitAt(HiddenCode, { difficulty: 'hard' });

    const result = playOn(
      onFinish,
      () => {
        for (let peg = 0; peg < 5; peg++) pressIfShown(/^Red$/);
        pressIfShown('Submit guess');
      },
      { pace: 100 }
    );

    expect(result.outcome).toBe('lose');
    expect(screen.getByText('The code was')).toBeInTheDocument();
  });

  it('clears a slot', () => {
    sitAt(HiddenCode);
    pressIfShown(/^Blue$/);
    press('Slot 1: Blue');
    press('Clear slot');
    expect(screen.getByRole('button', { name: 'Slot 1: empty' })).toBeInTheDocument();
  });
});
