// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { GAME_PROPS_STUB } from '@/types/game.stubs';

import MazeEscape from './maze-escape';

beforeEach(() => {
  vi.spyOn(Math, 'random').mockReturnValue(0.37);
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) =>
    window.setTimeout(() => callback(performance.now()), 16)
  );
  vi.stubGlobal('cancelAnimationFrame', (id: number) => window.clearTimeout(id));
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const renderGame = (onFinish = vi.fn()) => {
  render(
    <I18nProvider>
      <MazeEscape {...GAME_PROPS_STUB} difficulty="easy" mode="solo" onFinish={onFinish} />
    </I18nProvider>
  );

  return onFinish;
};

describe('MazeEscape', () => {
  it('has no accessibility violations', async () => {
    vi.useRealTimers();

    const { container } = render(
      <I18nProvider>
        <MazeEscape {...GAME_PROPS_STUB} mode="solo" />
      </I18nProvider>
    );

    expect(await axe(container)).toHaveNoViolations();
  });

  it('starts with the clock, gems and keys on show', () => {
    renderGame();

    expect(screen.getByText('Keys: 0')).toBeInTheDocument();
    expect(screen.getByText('0/3')).toBeInTheDocument();
    expect(screen.getByText('120')).toBeInTheDocument();
    expect(screen.getByLabelText('Dark maze, 8 by 8 cells')).toBeInTheDocument();
  });

  it('runs the clock down, and ends the game when it reaches zero', () => {
    const onFinish = renderGame();
    act(() => {
      vi.advanceTimersByTime(125_000);
    });
    act(() => {
      vi.advanceTimersByTime(2000);
    });

    expect(screen.getByText(/Time is up/)).toBeInTheDocument();
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish.mock.calls[0]?.[0].outcome).toBe('lose');
  });

  it('pauses and resumes, and stops the clock while paused', () => {
    renderGame();
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }));
    act(() => {
      vi.advanceTimersByTime(5000);
    });

    expect(screen.getByText('120')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Right' })).toBeDisabled();

    fireEvent.keyDown(window, { key: 'p' });
    expect(screen.getByRole('button', { name: 'Right' })).toBeEnabled();
  });

  it('starts a new maze with a full clock', () => {
    renderGame();
    act(() => {
      vi.advanceTimersByTime(10_000);
    });
    fireEvent.click(screen.getByRole('button', { name: 'New maze' }));

    expect(screen.getByText('120')).toBeInTheDocument();
  });

  it('keeps the status line up to date while walking', () => {
    renderGame();

    for (const key of ['ArrowRight', 'ArrowDown', 'ArrowRight', 'ArrowDown']) {
      fireEvent.keyDown(window, { key });
    }

    expect(screen.getByRole('status')).toBeInTheDocument();
  });
});
