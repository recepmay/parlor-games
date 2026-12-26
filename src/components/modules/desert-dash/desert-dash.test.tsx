// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { GAME_PROPS_STUB } from '@/types/game.stubs';

import DesertDash from './desert-dash';
import { advance } from './desert-dash.logic';

vi.mock('./desert-dash.logic', async (importOriginal) => {
  const original = await importOriginal<typeof import('./desert-dash.logic')>();

  return { ...original, advance: vi.fn(original.advance) };
});

// jsdom has no canvas, so drawing is skipped. The game rules are covered in the logic tests.
beforeAll(() => {
  HTMLCanvasElement.prototype.getContext = () => null;
});

beforeEach(() => window.localStorage.clear());

afterEach(() => {
  vi.useRealTimers();
  vi.mocked(advance).mockReset();
});

const renderGame = (onFinish = vi.fn()) => {
  render(
    <I18nProvider>
      <DesertDash {...GAME_PROPS_STUB} onFinish={onFinish} />
    </I18nProvider>
  );

  return onFinish;
};

describe('DesertDash', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(
      <I18nProvider>
        <DesertDash {...GAME_PROPS_STUB} />
      </I18nProvider>
    );

    expect(await axe(container)).toHaveNoViolations();
  });

  it('waits for the start button and shows the goal', () => {
    renderGame();

    expect(screen.getByRole('button', { name: 'Start' })).toBeInTheDocument();
    expect(screen.getByText('Press Start. Score 300 to win.')).toBeInTheDocument();
  });

  it('offers flap and pause controls once running, and pauses with the P key', () => {
    renderGame();

    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    expect(screen.getByRole('button', { name: 'Jump' })).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'p' });
    expect(screen.getByText('Paused')).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole('button', { name: 'Resume' })[0] as HTMLElement);
    expect(screen.queryByText('Paused')).toBeNull();
  });

  it('stops advancing the game while paused', () => {
    vi.useFakeTimers();
    renderGame();
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    act(() => {
      vi.advanceTimersByTime(100);
    });
    const callsWhileRunning = vi.mocked(advance).mock.calls.length;
    expect(callsWhileRunning).toBeGreaterThan(0);

    fireEvent.keyDown(window, { key: 'Escape' });
    act(() => {
      vi.advanceTimersByTime(200);
    });

    expect(vi.mocked(advance).mock.calls.length).toBe(callsWhileRunning);
  });

  it('reports a loss after a crash below the goal', () => {
    vi.useFakeTimers();
    const onFinish = renderGame();
    vi.mocked(advance).mockImplementation((play) => ({
      crashed: true,
      play: { ...play, distance: 20 },
    }));

    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    act(() => {
      vi.advanceTimersByTime(100);
    });
    act(() => {
      vi.advanceTimersByTime(800);
    });

    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ outcome: 'lose' }));
    expect(screen.getByText('Tripped at 2.')).toBeInTheDocument();
  });

  it('reports a win when the crash comes at or above the goal and saves the best score', () => {
    vi.useFakeTimers();
    const onFinish = renderGame();
    vi.mocked(advance).mockImplementation((play) => ({
      crashed: true,
      play: { ...play, distance: 3010 },
    }));

    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    act(() => {
      vi.advanceTimersByTime(100);
    });
    act(() => {
      vi.advanceTimersByTime(800);
    });

    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ outcome: 'win' }));
    expect(window.localStorage.getItem('bentolino:best:desert-dash:easy')).toBe('301');
  });

  it('does not report twice when frames keep arriving after a crash', () => {
    vi.useFakeTimers();
    const onFinish = renderGame();
    vi.mocked(advance).mockImplementation((play) => ({ crashed: true, play }));

    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(onFinish).toHaveBeenCalledTimes(1);
  });
});
