// @vitest-environment jsdom
import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { playOn, press, sitAt, wait } from '@/libraries/utilities/testing/game-table';

import WallRace from './wall-race';

afterEach(() => vi.restoreAllMocks());

const steps = () => screen.queryAllByRole('button', { name: /^Move to row/ });
const walls = () => screen.queryAllByRole('button', { name: /^Place a/ });

describe('a match of Wall Race', () => {
  it('is run to the end, by click and by key', () => {
    const onFinish = sitAt(WallRace);

    const result = playOn(onFinish, (turn) => {
      const [forwards] = steps();
      if (!forwards) return;
      if (turn % 2 === 0) fireEvent.click(forwards);
      else fireEvent.keyDown(forwards, { key: 'Enter' });
    });

    expect(result.summary).toMatch(/^Walls left: you 10, CPU \d+$/);
  });

  it('puts down a wall, which can be taken back', () => {
    sitAt(WallRace);
    fireEvent.click(screen.getByRole('radio', { name: 'Wall (10 left)' }));
    const [wall] = walls();
    fireEvent.pointerEnter(wall as Element);
    fireEvent.pointerLeave(wall as Element);
    fireEvent.click(wall as Element);
    wait(1_500);
    expect(screen.getByRole('radio', { name: 'Wall (9 left)' })).toBeInTheDocument();
    press('Take back');
    expect(screen.getByRole('radio', { name: 'Wall (10 left)' })).toBeInTheDocument();
  });
});
