// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import {
  createOnlineMatchStub,
  ONLINE_PLAYERS_STUB,
} from '@/libraries/utilities/online/online-match.stubs';
import { GAME_PROPS_STUB } from '@/types/game.stubs';

import RockPaperScissors from './rock-paper-scissors';

describe('RockPaperScissors', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(
      <I18nProvider>
        <RockPaperScissors {...GAME_PROPS_STUB} />
      </I18nProvider>
    );

    expect(await axe(container)).toHaveNoViolations();
  });

  describe('online', () => {
    it('plays the rounds back after a refresh, with the picks of both people', () => {
      const stub = createOnlineMatchStub('seat-1');

      const { container } = render(
        <I18nProvider>
          <RockPaperScissors
            {...GAME_PROPS_STUB}
            mode="online"
            online={stub.online}
            players={ONLINE_PLAYERS_STUB}
          />
        </I18nProvider>
      );

      act(() => stub.deliver({ move: 'rock' }, 'seat-1'));
      act(() => stub.deliver({ move: 'scissors' }, 'seat-2'));
      act(() => stub.deliver({ move: 'paper' }, 'seat-1'));

      // One round won, and the second waits for the other person.
      expect(container).toHaveTextContent(/Ada\s*1/);
      expect(screen.getByRole('status')).toHaveTextContent('Bo');
      expect(stub.send).not.toHaveBeenCalled();
    });

    const renderOnline = (localSeatId: string) => {
      const stub = createOnlineMatchStub(localSeatId);
      render(
        <I18nProvider>
          <RockPaperScissors
            {...GAME_PROPS_STUB}
            mode="online"
            online={stub.online}
            players={ONLINE_PLAYERS_STUB}
          />
        </I18nProvider>
      );

      return stub;
    };

    it('sends the pick and waits for the other player without showing it', () => {
      const { send } = renderOnline('seat-1');

      fireEvent.click(screen.getByRole('button', { name: 'Rock' }));

      expect(send).toHaveBeenCalledWith({ move: 'rock' }, 0);
      expect(screen.getByText('Move locked in. Waiting for Bo to choose.')).toBeTruthy();
    });

    it('reveals the round when the other pick arrives', () => {
      const { deliver } = renderOnline('seat-1');

      fireEvent.click(screen.getByRole('button', { name: 'Rock' }));
      act(() => deliver({ move: 'scissors' }, 'seat-2'));

      expect(screen.getByText('You win the round.')).toBeTruthy();
    });

    it('keeps an early pick from the other player until the local pick is made', () => {
      const { deliver } = renderOnline('seat-2');

      act(() => deliver({ move: 'rock' }, 'seat-1'));
      fireEvent.click(screen.getByRole('button', { name: 'Paper' }));

      expect(screen.getByText('You win the round.')).toBeTruthy();
    });

    it('ignores a pick that is not a move', () => {
      const { deliver } = renderOnline('seat-1');

      fireEvent.click(screen.getByRole('button', { name: 'Rock' }));
      act(() => deliver({ move: 'lizard' }, 'seat-2'));

      expect(screen.getByText('Move locked in. Waiting for Bo to choose.')).toBeTruthy();
    });
  });
});
