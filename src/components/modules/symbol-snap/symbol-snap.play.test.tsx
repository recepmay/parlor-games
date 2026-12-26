// @vitest-environment jsdom
import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { playOn, pressIfShown, sitAt } from '@/libraries/utilities/testing/game-table';

import SymbolSnap from './symbol-snap';

afterEach(() => vi.restoreAllMocks());

describe('a game of Symbol Snap', () => {
  it('is picked at until the time is up', () => {
    localStorage.setItem('bentolino:symbol-snap:tutorial-seen', 'yes');
    const onFinish = sitAt(SymbolSnap, { mode: 'solo' });

    const result = playOn(
      onFinish,
      (turn) => {
        if (pressIfShown(/^(start|play|next|see)/i)) return;

        const symbols = screen
          .queryAllByRole('button')
          .filter(
            (button) =>
              !button.hasAttribute('disabled') &&
              !/pause|restart|resume/i.test(button.textContent ?? '')
          );

        const symbol = symbols[turn % Math.max(1, symbols.length)];
        if (symbol) fireEvent.click(symbol);
      },
      { pace: 700 }
    );

    expect(result.summary).toMatch(/^Score \d+/);
  });
});
