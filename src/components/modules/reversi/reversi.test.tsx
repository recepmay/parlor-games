// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { act } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import {
  createOnlineMatchStub,
  ONLINE_PLAYERS_STUB,
} from '@/libraries/utilities/online-match.stubs';
import { GAME_PROPS_STUB } from '@/types/game.stubs';

import Reversi from './reversi';

const renderGame = () =>
  render(
    <I18nProvider>
      <Reversi {...GAME_PROPS_STUB} mode="local" />
    </I18nProvider>
  );

describe('Reversi', () => {
  it('has no accessibility violations', async () => {
    const { container } = renderGame();

    expect(await axe(container)).toHaveNoViolations();
  });

  it('enables only the four legal opening squares and places a disc when one is pressed', () => {
    renderGame();

    const enabled = screen
      .getAllByRole('button')
      .filter((button) => !button.hasAttribute('disabled'));
    expect(enabled).toHaveLength(4);

    fireEvent.click(enabled[0] as HTMLElement);

    expect(
      screen.getAllByRole('button').filter((button) => !button.hasAttribute('disabled'))
    ).toHaveLength(3);
  });

  describe('online', () => {
    const renderOnline = (localSeatId: string) => {
      const stub = createOnlineMatchStub(localSeatId);
      render(
        <I18nProvider>
          <Reversi
            {...GAME_PROPS_STUB}
            mode="online"
            online={stub.online}
            players={ONLINE_PLAYERS_STUB}
          />
        </I18nProvider>
      );
      return stub;
    };
    const enabledSquares = () =>
      screen.getAllByRole('button').filter((button) => !button.hasAttribute('disabled'));

    it('lets the first player place a disc, and tells the other player', () => {
      const { send } = renderOnline('seat-1');

      fireEvent.click(enabledSquares()[0]!);

      expect(send).toHaveBeenCalledWith({ index: expect.any(Number) }, 0);
    });

    it('keeps the board locked until the other player has moved, then applies their move', () => {
      const { deliver } = renderOnline('seat-2');
      expect(enabledSquares()).toHaveLength(0);

      // 19 is one of the four legal opening squares for the first player.
      act(() => deliver({ index: 19 }, 'seat-1'));

      expect(enabledSquares().length).toBeGreaterThan(0);
    });

    it('ignores a move that is not legal', () => {
      const { deliver } = renderOnline('seat-2');

      act(() => deliver({ index: 0 }, 'seat-1'));

      expect(enabledSquares()).toHaveLength(0);
    });
  });
});
