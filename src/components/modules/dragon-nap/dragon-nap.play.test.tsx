// @vitest-environment jsdom
import { fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { playOn, press, sitAt, wait } from '@/libraries/utilities/testing/game-table';

import DragonNap from './dragon-nap';

afterEach(() => vi.restoreAllMocks());

const isAsleep = () => screen.queryByText('Fast asleep. Go!') !== null;
const hold = () => screen.getByRole('button', { name: 'Hold to creep' });

beforeEach(() => {
  HTMLElement.prototype.setPointerCapture = () => undefined;
});

describe("a match of Dragon's Nap", () => {
  it('is won by creeping only while the dragon sleeps', () => {
    const onFinish = sitAt(DragonNap, { seed: 4 });
    press('Enter the cave');

    const result = playOn(
      onFinish,
      () => (isAsleep() ? fireEvent.pointerDown(hold()) : fireEvent.pointerUp(hold())),
      { pace: 20, turns: 4_000 }
    );

    expect(result.outcome).toBe('win');
  });

  it('sends somebody back who moves while the dragon is awake', () => {
    sitAt(DragonNap);
    press('Enter the cave');
    fireEvent.keyDown(window, { code: 'Space', key: ' ' });
    for (let step = 0; step < 400 && !screen.queryByText('It saw you! Back to the start.'); step++)
      wait(40);
    expect(screen.getByText('It saw you! Back to the start.')).toBeInTheDocument();
    fireEvent.keyUp(window, { code: 'Space', key: ' ' });
  });

  it('is lost by standing still', () => {
    const onFinish = sitAt(DragonNap, { difficulty: 'hard' });
    press('Enter the cave');
    expect(playOn(onFinish, () => undefined, { pace: 1_000 }).outcome).toBe('lose');
  });
});
