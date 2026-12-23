// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import type { OnlineMatch } from '@/types/game';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { GAME_PROPS_STUB } from '@/types/game.stubs';

import TicTacToe from './tic-tac-toe';

describe('TicTacToe', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(
      <I18nProvider>
        <TicTacToe {...GAME_PROPS_STUB} />
      </I18nProvider>
    );

    expect(await axe(container)).toHaveNoViolations();
  });

  describe('online', () => {
    const ONLINE_PLAYERS = [
      { id: 'seat-1', kind: 'human', name: 'Ada', tone: 'you' },
      { id: 'seat-2', kind: 'human', name: 'Bo', tone: 'cpu' },
    ] as const;

    const renderOnline = (localSeatId: string) => {
      const send = vi.fn();
      let deliver: (payload: unknown, seatId: string) => void = () => undefined;
      const online: OnlineMatch = {
        localSeatId,
        send,
        subscribe: (listener) => {
          deliver = listener;
          return () => undefined;
        },
      };
      render(
        <I18nProvider>
          <TicTacToe {...GAME_PROPS_STUB} mode="online" online={online} players={ONLINE_PLAYERS} />
        </I18nProvider>
      );
      return {
        deliver: (payload: unknown, seatId: string) => act(() => deliver(payload, seatId)),
        send,
      };
    };

    const cell = (row: number, column: number) =>
      screen.getByRole('button', { name: new RegExp(`row ${row}, column ${column}`, 'i') });

    it('sends the mark the player makes, and only on their own turn', () => {
      const { send } = renderOnline('seat-1');

      fireEvent.click(cell(1, 1));

      expect(send).toHaveBeenCalledWith({ cell: 0, kind: 'mark' }, 0);
      expect(cell(2, 2)).toHaveProperty('disabled', true);
    });

    it('shows the other player mark when it arrives, and then it is the local turn', () => {
      const { deliver } = renderOnline('seat-2');
      expect(cell(1, 1)).toHaveProperty('disabled', true);

      deliver({ cell: 0, kind: 'mark' }, 'seat-1');

      expect(cell(1, 1).getAttribute('aria-label')).toContain('X');
      expect(cell(2, 2)).toHaveProperty('disabled', false);
    });

    it('ignores a message that is not a move', () => {
      const { deliver } = renderOnline('seat-2');

      deliver({ cell: 99, kind: 'mark' }, 'seat-1');

      expect(cell(1, 1)).toHaveProperty('disabled', true);
    });
  });
});
