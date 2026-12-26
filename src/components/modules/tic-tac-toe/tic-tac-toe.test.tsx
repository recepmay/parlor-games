// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { StrictMode } from 'react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { createOnlineMatchStub } from '@/libraries/utilities/online/online-match.stubs';
import { GAME_PROPS_STUB, LOCAL_GAME_PROPS_STUB } from '@/types/game.stubs';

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

  it('counts a won round once, also when React runs everything twice', () => {
    render(
      <StrictMode>
        <I18nProvider>
          <TicTacToe {...LOCAL_GAME_PROPS_STUB} />
        </I18nProvider>
      </StrictMode>
    );

    const press = (row: number, column: number) =>
      fireEvent.click(
        screen.getByRole('button', { name: new RegExp(`row ${row}, column ${column}`, 'i') })
      );

    press(1, 1);
    press(2, 1);
    press(1, 2);
    press(2, 2);
    press(1, 3);

    expect(screen.getByText('1')).toBeInTheDocument();
    expect(screen.queryByText('2')).not.toBeInTheDocument();
  });

  describe('online', () => {
    const ONLINE_PLAYERS = [
      { id: 'seat-1', kind: 'human', name: 'Ada', tone: 'you' },
      { id: 'seat-2', kind: 'human', name: 'Bo', tone: 'cpu' },
    ] as const;

    const renderOnline = (localSeatId: string) => {
      const { deliver, online, send } = createOnlineMatchStub(localSeatId);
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

    it('takes no notice of a mark out of turn', () => {
      const { deliver } = renderOnline('seat-1');

      deliver({ cell: 0, kind: 'mark' }, 'seat-2');

      expect(cell(1, 1)).toHaveAccessibleName(/empty/i);
    });

    it('plays a round back after a refresh, with the marks of both people', () => {
      const { deliver } = renderOnline('seat-1');

      deliver({ cell: 0, kind: 'mark' }, 'seat-1');
      deliver({ cell: 4, kind: 'mark' }, 'seat-2');

      expect(cell(1, 1)).toHaveAccessibleName(/X/);
      expect(cell(2, 2)).toHaveAccessibleName(/O/);
      expect(cell(3, 3)).toHaveProperty('disabled', false);
    });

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
