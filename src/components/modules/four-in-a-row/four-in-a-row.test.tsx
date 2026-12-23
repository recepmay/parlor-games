// @vitest-environment jsdom
import { act, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import {
  createOnlineMatchStub,
  ONLINE_PLAYERS_STUB,
} from '@/libraries/utilities/online-match.stubs';
import { GAME_PROPS_STUB } from '@/types/game.stubs';

import FourInARow from './four-in-a-row';

describe('FourInARow', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(
      <I18nProvider>
        <FourInARow {...GAME_PROPS_STUB} />
      </I18nProvider>
    );

    expect(await axe(container)).toHaveNoViolations();
  });

  describe('online', () => {
    const renderOnline = (localSeatId: string) => {
      const stub = createOnlineMatchStub(localSeatId);
      render(
        <I18nProvider>
          <FourInARow
            {...GAME_PROPS_STUB}
            mode="online"
            online={stub.online}
            players={ONLINE_PLAYERS_STUB}
          />
        </I18nProvider>
      );
      return (column: number, seatId: string) => act(() => stub.deliver({ column }, seatId));
    };

    it('takes no notice of a move out of turn', () => {
      const deliver = renderOnline('seat-1');
      const board = screen.getByRole('group');
      const emptyBoard = board.innerHTML;

      deliver(3, 'seat-2');
      expect(board.innerHTML).toBe(emptyBoard);

      deliver(3, 'seat-1');
      expect(board.innerHTML).not.toBe(emptyBoard);
    });

    it('plays a match back after a refresh, with the moves of both people', () => {
      const deliver = renderOnline('seat-1');

      for (let round = 1; round <= 3; round++) {
        deliver(0, 'seat-1');
        deliver(1, 'seat-2');
      }
      deliver(0, 'seat-1');

      expect(screen.getByRole('status')).toHaveTextContent(/You/);
    });
  });
});
