// @vitest-environment jsdom
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import {
  createOnlineMatchStub,
  ONLINE_PLAYERS_STUB,
} from '@/libraries/utilities/online/online-match.stubs';
import { GAME_PROPS_STUB, LOCAL_GAME_PROPS_STUB } from '@/types/game.stubs';

import FiveInARow from './five-in-a-row';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

const renderGame = (onFinish = vi.fn()) => {
  render(
    <I18nProvider>
      <FiveInARow {...LOCAL_GAME_PROPS_STUB} onFinish={onFinish} />
    </I18nProvider>
  );

  return onFinish;
};

const point = (row: number, column: number) =>
  screen.getByRole('button', { name: new RegExp(`^Row ${row}, column ${column}:`) });

describe('FiveInARow', () => {
  it('has no accessibility violations', async () => {
    vi.useRealTimers();

    const { container } = render(
      <I18nProvider>
        <FiveInARow {...LOCAL_GAME_PROPS_STUB} />
      </I18nProvider>
    );

    expect(await axe(container)).toHaveNoViolations();
  });

  it('shows whose turn it is and changes it after each stone', () => {
    renderGame();
    expect(screen.getByText('Player 1 to play.')).toBeInTheDocument();

    fireEvent.click(point(7, 7));

    expect(screen.getByText('Player 2 to play.')).toBeInTheDocument();
    expect(point(7, 7)).toHaveAccessibleName('Row 7, column 7: Player 1 stone');
  });

  it('refuses a taken point with a message and keeps the turn', () => {
    renderGame();
    fireEvent.click(point(7, 7));

    fireEvent.click(point(7, 7));

    expect(screen.getByText('That point is taken.')).toBeInTheDocument();
    expect(point(7, 7)).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(point(1, 1));
    expect(screen.getByText('Player 1 to play.')).toBeInTheDocument();
  });

  it('is one tab stop, with the arrow keys moving between points', () => {
    renderGame();
    const first = point(1, 1);
    first.focus();

    fireEvent.keyDown(first, { key: 'ArrowRight' });

    expect(document.activeElement).toBe(point(1, 2));
    expect(
      within(screen.getByRole('group'))
        .getAllByRole('button')
        .filter((button) => button.tabIndex === 0)
    ).toHaveLength(1);
  });

  it('reports a win for player 1 once five in a row are down, and then accepts no more stones', () => {
    const onFinish = renderGame();

    for (let column = 1; column <= 5; column++) {
      fireEvent.click(point(1, column));
      if (column < 5) fireEvent.click(point(13, column));
    }

    expect(screen.getByText('Player 1 wins with five in a row.')).toBeInTheDocument();
    fireEvent.click(point(5, 5));
    expect(point(5, 5)).toHaveAccessibleName('Row 5, column 5: empty');
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ outcome: 'win' }));
  });

  it('reports a win for player 2 as a loss, which the template shows as "Player 2 wins"', () => {
    const onFinish = renderGame();
    fireEvent.click(point(1, 1));

    for (let column = 1; column <= 5; column++) {
      fireEvent.click(point(13, column));
      if (column < 5) fireEvent.click(point(2, column + 2));
    }

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ outcome: 'lose' }));
  });

  describe('online', () => {
    const renderOnline = (localSeatId: string) => {
      vi.useRealTimers();
      const stub = createOnlineMatchStub(localSeatId);
      render(
        <I18nProvider>
          <FiveInARow
            {...GAME_PROPS_STUB}
            mode="online"
            online={stub.online}
            players={ONLINE_PLAYERS_STUB}
          />
        </I18nProvider>
      );

      return stub;
    };

    it('sends the stone the first player places', () => {
      const { send } = renderOnline('seat-1');

      fireEvent.click(point(1, 1));

      expect(send).toHaveBeenCalledWith({ index: 0 }, 0);
    });

    it('does not let the second player place a stone on the first turn', () => {
      const { send } = renderOnline('seat-2');

      fireEvent.click(point(1, 1));

      expect(send).not.toHaveBeenCalled();
    });

    it('shows the other player stone when it arrives, then lets the local player move', () => {
      const { deliver, send } = renderOnline('seat-2');

      act(() => deliver({ index: 0 }, 'seat-1'));
      fireEvent.click(point(1, 2));

      expect(send).toHaveBeenCalledWith({ index: 1 }, 1);
    });

    it('ignores a stone sent out of turn', () => {
      const { deliver, send } = renderOnline('seat-2');

      act(() => deliver({ index: 0 }, 'seat-2'));
      fireEvent.click(point(1, 2));

      expect(send).not.toHaveBeenCalled();
    });
  });

  it('lets the computer answer a move, and locks the board while it thinks', () => {
    vi.useFakeTimers();
    render(
      <I18nProvider>
        <FiveInARow {...GAME_PROPS_STUB} mode="cpu" />
      </I18nProvider>
    );
    fireEvent.click(screen.getByRole('button', { name: /^Row 7, column 7:/ }));
    expect(screen.getByText(/^CPU to /)).toBeInTheDocument();

    // The computer can go again, so it gets the time for several moves.
    for (let turn = 0; turn < 12; turn += 1) {
      act(() => {
        vi.advanceTimersByTime(600);
      });
      if (screen.queryByText(/^You to play/)) break;
    }

    expect(screen.getByText(/^You to play/)).toBeInTheDocument();
    vi.useRealTimers();
  });
});
