// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { LOCAL_GAME_PROPS_STUB } from '@/types/game.stubs';

import TableHockey from './table-hockey';
import { advance, newMatch } from './table-hockey.logic';

vi.mock('./table-hockey.logic', async (importOriginal) => {
  const original = await importOriginal<typeof import('./table-hockey.logic')>();

  return { ...original, advance: vi.fn(original.advance) };
});

beforeEach(() => {
  vi.useFakeTimers();
  HTMLCanvasElement.prototype.getContext = () => null;
});

afterEach(() => {
  vi.useRealTimers();
  vi.mocked(advance).mockReset();
});

const renderGame = (onFinish = vi.fn()) => {
  const view = render(
    <I18nProvider>
      <TableHockey {...LOCAL_GAME_PROPS_STUB} onFinish={onFinish} />
    </I18nProvider>
  );

  return { onFinish, view };
};

const startMatch = () => fireEvent.click(screen.getByRole('button', { name: 'Start' }));

describe('TableHockey', () => {
  it('has no accessibility violations', async () => {
    vi.useRealTimers();
    const { view } = renderGame();

    expect(await axe(view.container)).toHaveNoViolations();
  });

  it('waits for the start button, then runs the match', () => {
    renderGame();
    expect(screen.getByText(/Press Start/)).toBeInTheDocument();

    startMatch();
    act(() => {
      vi.advanceTimersByTime(100);
    });

    expect(vi.mocked(advance)).toHaveBeenCalled();
    expect(screen.getByText('Play! Hit the puck into the other goal.')).toBeInTheDocument();
  });

  it('passes the keyboard controls of both players to the physics', () => {
    renderGame();
    startMatch();

    fireEvent.keyDown(window, { key: 'w' });
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    act(() => {
      vi.advanceTimersByTime(100);
    });

    const controls = vi.mocked(advance).mock.lastCall?.[2];
    expect(controls?.[1]).toEqual({ horizontal: 0, kind: 'direction', vertical: -1 });
    expect(controls?.[2]).toEqual({ horizontal: -1, kind: 'direction', vertical: 0 });

    fireEvent.keyUp(window, { key: 'w' });
    act(() => {
      vi.advanceTimersByTime(100);
    });
    expect(vi.mocked(advance).mock.lastCall?.[2][1]).toEqual({ kind: 'idle' });
  });

  it('shows a goal and the score', () => {
    renderGame();
    startMatch();
    vi.mocked(advance).mockImplementation((state) => ({
      ...state,
      lastGoalBy: 2,
      scores: { 1: 0, 2: 1 },
    }));

    act(() => {
      vi.advanceTimersByTime(100);
    });

    expect(screen.getByText('Goal for Player 2!')).toBeInTheDocument();
  });

  it('reports the winner once the match is over', () => {
    const { onFinish } = renderGame();
    startMatch();
    vi.mocked(advance).mockImplementation((state) => ({
      ...state,
      scores: { 1: 5, 2: 2 },
      status: 'finished',
      winner: 1,
    }));

    act(() => {
      vi.advanceTimersByTime(100);
    });
    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(screen.getByText('Player 1 wins 5 to 2.')).toBeInTheDocument();
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ outcome: 'win' }));
  });

  it('starts from a fresh match each time', () => {
    expect(newMatch().scores).toEqual({ 1: 0, 2: 0 });
  });
});
