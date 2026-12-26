// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { GAME_PROPS_STUB, LOCAL_GAME_PROPS_STUB } from '@/types/game.stubs';

import PaperSoccer from './paper-soccer';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

const renderGame = (onFinish = vi.fn()) => {
  const view = render(
    <I18nProvider>
      <PaperSoccer {...LOCAL_GAME_PROPS_STUB} onFinish={onFinish} />
    </I18nProvider>
  );

  return { onFinish, view };
};

const kicks = () => screen.getAllByRole('button', { name: /^Kick/ });

describe('PaperSoccer', () => {
  it('has no accessibility violations', async () => {
    vi.useRealTimers();
    const { view } = renderGame();

    expect(await axe(view.container)).toHaveNoViolations();
  });

  it('offers the eight neighbouring points at the start, with player 1 to kick', () => {
    renderGame();

    expect(kicks()).toHaveLength(8);
    expect(screen.getByText('Player 1 to kick.')).toBeInTheDocument();
  });

  it('moves the ball and passes the turn, with the choice of points following the ball', () => {
    renderGame();

    fireEvent.click(screen.getByRole('button', { name: 'Kick to column 5, row 5' }));

    expect(screen.getByText('Player 2 to kick.')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Kick to column 5, row 5' })
    ).not.toBeInTheDocument();
    expect(kicks()).toHaveLength(7);
  });

  it('moves with the keyboard', () => {
    renderGame();

    fireEvent.keyDown(window, { key: 'ArrowUp' });
    expect(screen.getByText('Player 2 to kick.')).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'q' });
    expect(screen.getByText('Player 1 to kick.')).toBeInTheDocument();
  });

  it('gives the same player another kick after the ball bounces', () => {
    renderGame();
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    fireEvent.keyDown(window, { key: 'ArrowRight' });

    expect(screen.getByText('Player 2 bounced off a line and kicks again.')).toBeInTheDocument();
  });

  it('says so when a move is refused', () => {
    renderGame();
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    fireEvent.keyDown(window, { key: 'ArrowLeft' });

    expect(screen.getByText('There is already a line there.')).toBeInTheDocument();
  });

  it('ends with a goal and reports the winner', () => {
    const { onFinish } = renderGame();

    for (const key of ['ArrowUp', 'ArrowUp', 'ArrowUp', 'ArrowUp', 'ArrowUp', 'ArrowUp']) {
      fireEvent.keyDown(window, { key });
    }

    expect(screen.getByText('Goal! Player 1 wins.')).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ outcome: 'win' }));
    expect(screen.queryAllByRole('button', { name: /^Kick/ })).toHaveLength(0);
  });

  it('lets the computer answer a move, and locks the board while it thinks', () => {
    vi.useFakeTimers();
    render(
      <I18nProvider>
        <PaperSoccer {...GAME_PROPS_STUB} mode="cpu" />
      </I18nProvider>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Kick to column 5, row 5' }));
    expect(screen.getByText(/^CPU to /)).toBeInTheDocument();

    // The computer can go again, so it gets the time for several moves.
    for (let turn = 0; turn < 12; turn += 1) {
      act(() => {
        vi.advanceTimersByTime(600);
      });
      if (screen.queryByText(/^You to kick/)) break;
    }

    expect(screen.getByText(/^You to kick/)).toBeInTheDocument();
    vi.useRealTimers();
  });
});
