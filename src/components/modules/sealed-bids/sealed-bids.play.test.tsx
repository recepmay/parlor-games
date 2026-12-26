// @vitest-environment jsdom
import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { playOn, press, pressIfShown, sitAt } from '@/libraries/utilities/testing/game-table';

import SealedBids from './sealed-bids';

afterEach(() => vi.restoreAllMocks());

const bid = (coins: number) => {
  const field = screen.queryByRole('spinbutton') ?? screen.queryByRole('textbox');
  if (field && !field.hasAttribute('disabled'))
    fireEvent.change(field, { target: { value: String(coins) } });
};

describe('a match of Sealed Bids', () => {
  it.each([0, 25, 45])('is played with bids of %i coins', (coins) => {
    const onFinish = sitAt(SealedBids, { seed: coins + 1 });

    const result = playOn(onFinish, () => {
      if (pressIfShown(/^(next|see)/i)) return;
      bid(coins);
      if (!pressIfShown('Lock in bid')) return;

      if (screen.queryByText(/^Enter a whole number/)) {
        bid(0);
        press('Lock in bid');
      }
    });

    expect(result.summary).toMatch(/^Final worth: you \d+ coins?, CPU \d+ coins?\.$/);
  });

  it('refuses a bid that is higher than the coins that are left', () => {
    sitAt(SealedBids);
    bid(9_999);
    pressIfShown('Lock in bid');
    expect(screen.getByText(/^Enter a whole number from 0 to/)).toBeInTheDocument();
  });
});
