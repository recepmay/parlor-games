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

import WordChain from './word-chain';

beforeEach(() => {
  vi.useFakeTimers();
  window.localStorage.clear();
});

afterEach(() => vi.useRealTimers());

const renderGame = (
  mode: 'cpu' | 'local',
  onFinish = vi.fn(),
  difficulty: 'easy' | 'hard' = 'easy'
) => {
  render(
    <I18nProvider>
      <WordChain
        {...(mode === 'local' ? LOCAL_GAME_PROPS_STUB : GAME_PROPS_STUB)}
        difficulty={difficulty}
        mode={mode}
        onFinish={onFinish}
      />
    </I18nProvider>
  );

  return onFinish;
};

const play = (word: string) => {
  fireEvent.change(screen.getByLabelText(/your word/), { target: { value: word } });
  fireEvent.click(screen.getByRole('button', { name: 'Play word' }));
};

const advanceSeconds = (seconds: number) =>
  act(() => {
    vi.advanceTimersByTime(seconds * 1000);
  });

describe('WordChain', () => {
  it('has no accessibility violations at the start or with words in the chain', async () => {
    vi.useRealTimers();

    const { container } = render(
      <I18nProvider>
        <WordChain {...LOCAL_GAME_PROPS_STUB} />
      </I18nProvider>
    );

    expect(await axe(container)).toHaveNoViolations();

    play('apple');

    expect(await axe(container)).toHaveNoViolations();
  });

  it('accepts any word first and then asks for the last letter', () => {
    renderGame('local');
    expect(screen.getByText('Start with any word')).toBeInTheDocument();

    play('apple');

    expect(screen.getByText('Next word starts with E')).toBeInTheDocument();
    expect(screen.getByText('Player 2, play a word that starts with E.')).toBeInTheDocument();
    expect(screen.getByText('Chain: 1 word.')).toBeInTheDocument();
  });

  it('refuses a wrong first letter, an unknown word and a repeat without ending the turn', () => {
    renderGame('local');
    play('apple');

    play('tiger');
    expect(screen.getByText('The word must start with E.')).toBeInTheDocument();
    play('exxzz');
    expect(screen.getByText('That word is not in the dictionary.')).toBeInTheDocument();
    play('eagle');
    play('eagle');
    expect(screen.getByText('That word has already been played.')).toBeInTheDocument();
    expect(screen.getByText('Chain: 2 words.')).toBeInTheDocument();
  });

  it('refuses short words and entries that are not letters', () => {
    renderGame('local');

    play('at');
    expect(screen.getByText('Words need at least three letters.')).toBeInTheDocument();
    play('ice cream');
    expect(screen.getByText('Use letters only, with no spaces.')).toBeInTheDocument();
  });

  it('ends the round and names the winner when a player runs out of time', () => {
    const onFinish = renderGame('local');
    play('apple');

    advanceSeconds(25);

    expect(screen.getByText(/Player 2 ran out of time. Player 1 wins./)).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ outcome: 'win' }));
  });

  it('lets a player give up', () => {
    const onFinish = renderGame('local');
    play('apple');
    play('eagle');

    fireEvent.click(screen.getByRole('button', { name: 'Give up' }));

    expect(screen.getByText(/Player 1 gave up. Player 2 wins./)).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ outcome: 'lose' }));
  });

  it('has the computer answer with a word that starts with the right letter', () => {
    renderGame('cpu');
    play('apple');
    expect(screen.getByText('The computer is thinking.')).toBeInTheDocument();

    advanceSeconds(1);

    const reply = screen.getAllByRole('listitem')[1]?.textContent ?? '';
    expect(reply.replace('CPU: ', '').startsWith('e')).toBe(true);
    expect(screen.getByText(/Chain: 2 words\./)).toBeInTheDocument();
    expect(screen.getByLabelText(/your word/)).toBeEnabled();
  });

  it('does not run the clock while the computer is thinking', () => {
    renderGame('cpu');
    play('apple');

    advanceSeconds(0.5);

    expect(screen.getByRole('timer')).toHaveTextContent('25 s left');
  });

  it('remembers the longest chain against the computer', () => {
    renderGame('cpu');
    play('apple');
    advanceSeconds(1);

    expect(window.localStorage.getItem('bentolino:best:word-chain-chain')).toBe('1');
  });

  describe('online', () => {
    const renderOnline = (localSeatId: string) => {
      const stub = createOnlineMatchStub(localSeatId);
      render(
        <I18nProvider>
          <WordChain
            {...GAME_PROPS_STUB}
            mode="online"
            online={stub.online}
            players={ONLINE_PLAYERS_STUB}
          />
        </I18nProvider>
      );

      return stub;
    };

    it('sends the word the first player plays', () => {
      const { send } = renderOnline('seat-1');

      fireEvent.change(screen.getByLabelText('Ada, your word'), { target: { value: 'apple' } });
      fireEvent.click(screen.getByRole('button', { name: 'Play word' }));

      expect(send).toHaveBeenCalledWith({ kind: 'word', word: 'apple' }, 0);
    });

    it('does not let the second player type before the first has played', () => {
      renderOnline('seat-2');

      expect(screen.getByLabelText('Ada, your word')).toHaveProperty('disabled', true);
    });

    it('shows the other word and then lets the local player answer', () => {
      const { deliver } = renderOnline('seat-2');

      act(() => deliver({ kind: 'word', word: 'apple' }, 'seat-1'));

      expect(screen.getByLabelText('Bo, your word')).toHaveProperty('disabled', false);
    });

    it('ends the match when the other player gives up', () => {
      const onFinish = vi.fn();
      vi.useFakeTimers();
      const stub = createOnlineMatchStub('seat-2');
      render(
        <I18nProvider>
          <WordChain
            {...GAME_PROPS_STUB}
            mode="online"
            onFinish={onFinish}
            online={stub.online}
            players={ONLINE_PLAYERS_STUB}
          />
        </I18nProvider>
      );

      act(() => stub.deliver({ kind: 'forfeit', reason: 'gave-up' }, 'seat-1'));
      act(() => vi.advanceTimersByTime(2000));

      expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ outcome: 'win' }));
      vi.useRealTimers();
    });
  });
});
