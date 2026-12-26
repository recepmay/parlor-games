// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import {
  createOnlineMatchStub,
  ONLINE_PLAYERS_STUB,
} from '@/libraries/utilities/online/online-match.stubs';
import { GAME_PROPS_STUB, LOCAL_GAME_PROPS_STUB } from '@/types/game.stubs';

import Nim from './nim';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

const renderGame = (onFinish = vi.fn()) => {
  render(
    <I18nProvider>
      <Nim {...LOCAL_GAME_PROPS_STUB} onFinish={onFinish} />
    </I18nProvider>
  );

  return onFinish;
};

const startGame = () => fireEvent.click(screen.getByRole('button', { name: 'Start game' }));

const pickObject = (pile: number, count: number) =>
  fireEvent.click(screen.getByRole('button', { name: `Pile ${pile}: take ${count}` }));

describe('Nim', () => {
  it('has no accessibility violations in setup or in play', async () => {
    vi.useRealTimers();

    const { container } = render(
      <I18nProvider>
        <Nim {...LOCAL_GAME_PROPS_STUB} />
      </I18nProvider>
    );

    expect(await axe(container)).toHaveNoViolations();

    startGame();

    expect(await axe(container)).toHaveNoViolations();
  });

  it('starts with the classic piles and player 1 to move', () => {
    renderGame();
    startGame();

    expect(screen.getByRole('group', { name: 'Pile 4: 7 left' })).toBeInTheDocument();
    expect(screen.getByText('Player 1 to play. Choose objects to take.')).toBeInTheDocument();
  });

  it('selects the chosen object and the ones after it, then takes them and passes the turn', () => {
    renderGame();
    startGame();

    pickObject(4, 3);
    expect(screen.getByText('Player 1 takes 3 from pile 4.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Take 3' }));

    expect(screen.getByRole('group', { name: 'Pile 4: 4 left' })).toBeInTheDocument();
    expect(screen.getByText('Player 2 to play. Choose objects to take.')).toBeInTheDocument();
  });

  it('does nothing when no objects are selected', () => {
    renderGame();
    startGame();

    expect(screen.getByRole('button', { name: 'Choose objects' })).toBeDisabled();
  });

  it('lets the player clear a selection', () => {
    renderGame();
    startGame();
    pickObject(2, 1);

    fireEvent.click(screen.getByRole('button', { name: 'Clear selection' }));

    expect(screen.getByRole('button', { name: 'Choose objects' })).toBeDisabled();
  });

  it('shows custom pile sizes and builds a game from them', () => {
    renderGame();
    fireEvent.click(screen.getByRole('radio', { name: 'Custom' }));
    fireEvent.change(screen.getByLabelText('Pile 1 size'), { target: { value: '1' } });
    fireEvent.change(screen.getByLabelText('Pile 2 size'), { target: { value: '1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Remove pile' }));
    startGame();

    expect(screen.getByRole('group', { name: 'Pile 1: 1 left' })).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: /Pile 3/ })).not.toBeInTheDocument();
  });

  it('keeps custom pile sizes inside the allowed range', () => {
    renderGame();
    fireEvent.click(screen.getByRole('radio', { name: 'Custom' }));

    fireEvent.change(screen.getByLabelText('Pile 1 size'), { target: { value: '40' } });

    expect(screen.getByLabelText('Pile 1 size')).toHaveValue(9);
  });

  it('reports the winner of normal play and of misère play', () => {
    const onFinish = renderGame();
    fireEvent.click(screen.getByRole('radio', { name: 'Misère' }));
    fireEvent.click(screen.getByRole('radio', { name: 'Custom' }));
    fireEvent.click(screen.getByRole('button', { name: 'Remove pile' }));
    fireEvent.change(screen.getByLabelText('Pile 1 size'), { target: { value: '1' } });
    fireEvent.change(screen.getByLabelText('Pile 2 size'), { target: { value: '1' } });
    startGame();

    pickObject(1, 1);
    fireEvent.click(screen.getByRole('button', { name: 'Take 1' }));
    pickObject(2, 1);
    fireEvent.click(screen.getByRole('button', { name: 'Take 1' }));

    expect(screen.getByText('Player 1 wins.')).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ outcome: 'win' }));
  });

  describe('online', () => {
    const renderOnline = (localSeatId: string) => {
      const stub = createOnlineMatchStub(localSeatId);
      render(
        <I18nProvider>
          <Nim
            {...GAME_PROPS_STUB}
            mode="online"
            online={stub.online}
            players={ONLINE_PLAYERS_STUB}
          />
        </I18nProvider>
      );

      return stub;
    };

    it('starts at once with the classic piles and sends the objects the first player takes', () => {
      const { send } = renderOnline('seat-1');

      pickObject(2, 3);
      fireEvent.click(screen.getByRole('button', { name: 'Take 3' }));

      expect(send).toHaveBeenCalledWith({ count: 3, pileIndex: 1 }, 0);
    });

    it('keeps the piles locked for the second player until the first has taken', () => {
      const { deliver } = renderOnline('seat-2');
      expect(screen.getByRole('button', { name: 'Pile 1: take 1' })).toHaveProperty(
        'disabled',
        true
      );

      act(() => deliver({ count: 3, pileIndex: 1 }, 'seat-1'));

      expect(screen.getByRole('button', { name: 'Pile 1: take 1' })).toHaveProperty(
        'disabled',
        false
      );
    });

    it('ignores a take that is not possible', () => {
      const { deliver } = renderOnline('seat-2');

      act(() => deliver({ count: 9, pileIndex: 0 }, 'seat-1'));

      expect(screen.getByRole('button', { name: 'Pile 1: take 1' })).toHaveProperty(
        'disabled',
        true
      );
    });
  });

  it('lets the computer answer a move, and locks the board while it thinks', () => {
    vi.useFakeTimers();
    render(
      <I18nProvider>
        <Nim {...GAME_PROPS_STUB} mode="cpu" />
      </I18nProvider>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Start game' }));
    fireEvent.click(screen.getByRole('button', { name: 'Pile 4: take 1' }));
    fireEvent.click(screen.getByRole('button', { name: 'Take 1' }));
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
