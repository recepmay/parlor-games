// @vitest-environment jsdom
import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { playOn, press, pressIfShown, sitAt, wait } from '@/libraries/utilities/testing/game-table';

import InnerClock from './inner-clock';

afterEach(() => vi.restoreAllMocks());

const target = () => Number(/Stop at ([\d.]+) seconds/.exec(document.body.textContent ?? '')?.[1]);

describe('a match of Inner Clock', () => {
  it('is won by somebody with a perfect clock', () => {
    const onFinish = sitAt(InnerClock, { difficulty: 'hard' });

    const result = playOn(onFinish, () => {
      if (pressIfShown('Start')) {
        wait(target() * 1_000);
        press('Stop');
      } else pressIfShown(/^(next|see)/i);
    });

    expect(result.outcome).toBe('win');
  });

  it('hides the clock after two seconds, and is lost by stopping at once', () => {
    const onFinish = sitAt(InnerClock);
    press('Start');
    expect(screen.getByText('Watch the clock…')).toBeInTheDocument();
    wait(2_500);
    expect(screen.getByText('Keep counting in your head.')).toBeInTheDocument();
    press('Stop');

    const result = playOn(
      onFinish,
      () => pressIfShown('Start') || pressIfShown('Stop') || pressIfShown(/^(next|see)/i)
    );

    expect(result.outcome).toBe('lose');
  });
});
