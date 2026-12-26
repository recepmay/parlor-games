// @vitest-environment jsdom
import { fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { playOn, pressIfShown, sitAt } from '@/libraries/utilities/testing/game-table';

import TrainTracks from './train-tracks';

beforeEach(() => {
  // jsdom has no layout, so no element is ever under the finger.
  document.elementFromPoint = () => null;
});

afterEach(() => vi.restoreAllMocks());

const squares = () => screen.getAllByRole('button', { name: /^Row \d+, column \d+/ });
const label = (position: number) => squares()[position]?.getAttribute('aria-label') ?? '';

describe('a game of Train Tracks', () => {
  it('is solved with hints', () => {
    const onFinish = sitAt(TrainTracks);
    expect(playOn(onFinish, () => pressIfShown('Hint')).outcome).toBe('win');
  });

  it('goes from empty to track, to a cross and back', () => {
    sitAt(TrainTracks);
    const position = squares().findIndex((_, index) => label(index).endsWith(': empty'));

    const tap = () => {
      const square = squares()[position] as HTMLElement;
      fireEvent.pointerDown(square, { pointerId: 1 });
      fireEvent.pointerUp(square, { pointerId: 1 });
      fireEvent.click(square, { detail: 0 });
    };

    const states = new Set([label(position)]);

    for (let round = 0; round < 3; round++) {
      tap();
      states.add(label(position));
    }

    expect(states.size).toBeGreaterThan(1);
    for (const key of ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'x', ' '])
      fireEvent.keyDown(squares()[position] as HTMLElement, { key });
  });
});
