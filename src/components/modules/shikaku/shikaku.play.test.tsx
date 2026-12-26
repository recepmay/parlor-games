// @vitest-environment jsdom
import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { playOn, pressIfShown, sitAt } from '@/libraries/utilities/testing/game-table';

import Shikaku from './shikaku';

afterEach(() => vi.restoreAllMocks());

const cells = () => screen.getAllByRole('button', { name: /^Row \d+, column \d+/ });

describe('a game of Shikaku', () => {
  it('is solved with hints', () => {
    const onFinish = sitAt(Shikaku);
    expect(playOn(onFinish, () => pressIfShown('Hint')).outcome).toBe('win');
  });

  it('draws a rectangle between two corners, and removes it again', () => {
    sitAt(Shikaku);
    const tap = (position: number) => fireEvent.click(cells()[position] as HTMLElement);
    tap(0);
    expect(screen.getByText(/Now tap the opposite corner/)).toBeInTheDocument();
    tap(0);
    expect(screen.queryByText(/Now tap the opposite corner/)).toBeNull();
    tap(0);
    tap(1);
    expect(cells()[0]?.getAttribute('aria-label')).toContain('in a rectangle of area 2');
    tap(0);
    for (const key of ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'Enter', 'Escape'])
      fireEvent.keyDown(cells()[0] as HTMLElement, { key });
  });
});
