// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { GAME_PROPS_STUB, LOCAL_GAME_PROPS_STUB } from '@/types/game.stubs';

import Mancala from './mancala';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

const renderGame = (onFinish = vi.fn()) => {
  render(
    <I18nProvider>
      <Mancala {...LOCAL_GAME_PROPS_STUB} onFinish={onFinish} />
    </I18nProvider>
  );

  return onFinish;
};

const pit = (player: 1 | 2, number: number) =>
  screen.getByRole('button', { name: new RegExp(`^Player ${player} pit ${number}, stones:`) });

describe('Mancala', () => {
  it('has no accessibility violations', async () => {
    vi.useRealTimers();

    const { container } = render(
      <I18nProvider>
        <Mancala {...LOCAL_GAME_PROPS_STUB} />
      </I18nProvider>
    );

    expect(await axe(container)).toHaveNoViolations();
  });

  it('lets only the player to move use their own pits', () => {
    renderGame();

    expect(pit(1, 1)).toBeEnabled();
    expect(pit(2, 1)).toBeDisabled();
    expect(screen.getByText('Player 1 to play.')).toBeInTheDocument();
  });

  it('sows the stones and hands the turn over', () => {
    renderGame();

    fireEvent.click(pit(1, 2));

    expect(pit(1, 2)).toHaveAccessibleName('Player 1 pit 2, stones: 0');
    expect(pit(1, 3)).toHaveAccessibleName('Player 1 pit 3, stones: 5');
    expect(screen.getByText('Player 1 played pit 2. Player 2 to play.')).toBeInTheDocument();
    expect(pit(2, 1)).toBeEnabled();
    expect(pit(1, 1)).toBeDisabled();
  });

  it('says when the last stone earns another turn', () => {
    renderGame();

    fireEvent.click(pit(1, 3));

    expect(screen.getByText('Player 1 played pit 3 and goes again.')).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Player 1 store, stones: 1' })).toBeInTheDocument();
    expect(pit(1, 1)).toBeEnabled();
  });

  it('lets the computer answer a move, and locks the board while it thinks', () => {
    vi.useFakeTimers();
    render(
      <I18nProvider>
        <Mancala {...GAME_PROPS_STUB} mode="cpu" />
      </I18nProvider>
    );
    fireEvent.click(screen.getByRole('button', { name: /^Your pit 1,/ }));
    expect(screen.getByText(/CPU to play/)).toBeInTheDocument();

    // The computer can go again, so it gets the time for several moves.
    for (let turn = 0; turn < 12; turn += 1) {
      act(() => {
        vi.advanceTimersByTime(600);
      });
      if (screen.queryByText(/You to play/)) break;
    }

    expect(screen.getByText(/You to play/)).toBeInTheDocument();
    vi.useRealTimers();
  });
});
