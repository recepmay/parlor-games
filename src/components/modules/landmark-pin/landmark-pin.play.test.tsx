// @vitest-environment jsdom
import { fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { playOn, pressIfShown, sitAt } from '@/libraries/utilities/testing/game-table';

import LandmarkPin from './landmark-pin';

afterEach(() => vi.restoreAllMocks());

beforeEach(() =>
  vi.stubGlobal(
    'fetch',
    vi.fn(() => Promise.reject(new Error('No internet')))
  )
);

describe('a match of Landmark Pin', () => {
  it('is played with the keyboard, also when no photo can be loaded', () => {
    const onFinish = sitAt(LandmarkPin);

    const result = playOn(
      onFinish,
      (turn) => {
        if (pressIfShown(/^(next|see)/i)) return;
        const map = screen.getByLabelText(/^World map/);
        for (const key of ['ArrowRight', 'ArrowUp', '+', '-', 'Enter'])
          fireEvent.keyDown(map, { key });
        if (turn === 2)
          for (const name of ['Zoom in', 'Zoom out', 'Whole world']) pressIfShown(name);
        pressIfShown('Lock in pin');
      },
      { pace: 1_500 }
    );

    expect(result.summary).toMatch(/^Final score: you \d, CPU \d$/);
  });
});
