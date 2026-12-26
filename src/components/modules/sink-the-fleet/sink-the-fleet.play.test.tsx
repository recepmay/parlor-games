// @vitest-environment jsdom
import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { playOn, press, sitAt } from '@/libraries/utilities/testing/game-table';

import SinkTheFleet from './sink-the-fleet';

afterEach(() => vi.restoreAllMocks());

const targets = () => screen.getAllByRole('button', { name: /^Fire at .*not fired at$/ });

const shootAt = (choose: (count: number) => number) => () => {
  const open = targets().filter((cell) => !cell.hasAttribute('disabled'));
  const cell = open[choose(open.length)];
  if (cell) fireEvent.click(cell);
};

describe('a match of Sink the Fleet', () => {
  it('starts once every ship has been placed by hand', () => {
    sitAt(SinkTheFleet);
    expect(screen.getByRole('button', { name: 'Start the battle' })).toBeDisabled();
    press('Horizontal');
    expect(screen.getByRole('button', { name: 'Vertical' })).toBeInTheDocument();
    press('Vertical');

    for (let row = 1; screen.queryByText('Your fleet is ready.') === null && row < 8; row++) {
      const cell = screen.getByRole('button', { name: `Row ${row}, column 1` });
      fireEvent.pointerEnter(cell);
      fireEvent.click(cell);
    }

    expect(screen.getByText('Your fleet is ready.')).toBeInTheDocument();
    press('Clear');
    expect(screen.queryByText('Your fleet is ready.')).toBeNull();
  });

  it('takes turns until one fleet is gone', () => {
    const onFinish = sitAt(SinkTheFleet, { difficulty: 'hard' });
    press('Place randomly');
    press('Start the battle');

    const result = playOn(
      onFinish,
      shootAt(() => 0),
      { pace: 800 }
    );

    expect(result.outcome).toMatch(/win|lose/);
  });

  it('does not shoot while the CPU is aiming', () => {
    sitAt(SinkTheFleet);
    press('Place randomly');
    press('Start the battle');
    const before = targets().length;
    shootAt(() => 3)();
    fireEvent.click(targets()[0] as HTMLElement);
    expect(targets()).toHaveLength(before - 1);
  });
});
