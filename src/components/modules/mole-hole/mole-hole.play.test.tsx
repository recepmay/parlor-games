// @vitest-environment jsdom
import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { playOn, press, pressIfShown, sitAt } from '@/libraries/utilities/testing/game-table';

import MoleHole from './mole-hole';

afterEach(() => vi.restoreAllMocks());

const targets = (kind: RegExp) => screen.queryAllByRole('button', { name: kind });
const seeResult = () => pressIfShown('See the result');

describe('a match of Mole Hole', () => {
  it('is won by hitting every mole, by touch and by key', () => {
    const onFinish = sitAt(MoleHole);
    press('Start');

    const result = playOn(
      onFinish,
      (turn) => {
        const [mole] = targets(/, (golden )?mole$/);
        if (mole && turn % 2 === 0) fireEvent.pointerDown(mole, { pointerType: 'touch' });
        else if (mole)
          fireEvent.keyDown(window, { key: /\d/.exec(mole.getAttribute('aria-label') ?? '')?.[0] });
        seeResult();
      },
      { pace: 80, turns: 500 }
    );

    expect(result.outcome).toBe('win');
  });

  it('is lost by hitting only the bombs', () => {
    const onFinish = sitAt(MoleHole, { difficulty: 'hard' });
    press('Start');

    const result = playOn(
      onFinish,
      () => {
        for (const bomb of targets(/, (bomb|sick mole)$/)) fireEvent.click(bomb);
        seeResult();
      },
      { pace: 80, turns: 500 }
    );

    expect(result.outcome).toBe('lose');
  });

  it('does nothing before the start', () => {
    sitAt(MoleHole);
    fireEvent.keyDown(window, { key: '1' });
    expect(screen.getByText('Tap the moles, not the bombs. Ready?')).toBeInTheDocument();
  });
});
