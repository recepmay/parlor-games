// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { GAME_PROPS_STUB } from '@/types/game.stubs';

import CrumbChase from './crumb-chase';
import { advance } from './crumb-chase.logic';

vi.mock('./crumb-chase.logic', async (importOriginal) => {
  const original = await importOriginal<typeof import('./crumb-chase.logic')>();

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
      <CrumbChase {...GAME_PROPS_STUB} onFinish={onFinish} />
    </I18nProvider>
  );

  return onFinish;
};

describe('CrumbChase', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(
      <I18nProvider>
        <CrumbChase {...GAME_PROPS_STUB} />
      </I18nProvider>
    );

    expect(await axe(container)).toHaveNoViolations();
  });

  it('waits for the start button and shows the goal', () => {
    renderGame();

    expect(screen.getByRole('button', { name: 'Start' })).toBeInTheDocument();
    expect(screen.getByText('Press Start. Gardens to clear: 1.')).toBeInTheDocument();
  });

  it('offers steering and pause controls once running, and pauses with the P key', () => {
    renderGame();

    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    expect(screen.getByRole('button', { name: 'Left' })).toBeInTheDocument();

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

  it('reports a loss when the invaders win and shows the score', () => {
    vi.useFakeTimers();
    const onFinish = renderGame();
    vi.mocked(advance).mockImplementation((play) => ({
      events: [],
      play: { ...play, score: 120, status: 'lost' },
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
    expect(screen.getByText('Caught by the cats. 120 points.')).toBeInTheDocument();
  });

  it('reports a win when every wave is cleared and saves the best score', () => {
    vi.useFakeTimers();
    const onFinish = renderGame();
    vi.mocked(advance).mockImplementation((play) => ({
      events: [],
      play: { ...play, score: 340, status: 'won' },
    }));

    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    act(() => {
      vi.advanceTimersByTime(100);
    });
    act(() => {
      vi.advanceTimersByTime(800);
    });

    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ outcome: 'win' }));
    expect(window.localStorage.getItem('bentolino:best:crumb-chase:easy')).toBe('340');
  });

  it('does not report twice when frames keep arriving after the end', () => {
    vi.useFakeTimers();
    const onFinish = renderGame();
    vi.mocked(advance).mockImplementation((play) => ({
      events: [],
      play: { ...play, status: 'lost' },
    }));

    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(onFinish).toHaveBeenCalledTimes(1);
  });

  it('turns Crumb Chase with the arrow keys and the on-screen buttons', () => {
    vi.useFakeTimers();
    renderGame();
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));

    fireEvent.keyDown(window, { key: 'ArrowUp' });
    act(() => {
      vi.advanceTimersByTime(50);
    });
    expect(vi.mocked(advance).mock.calls.at(-1)?.[0].mouse.want).toBe('up');

    fireEvent.click(screen.getByRole('button', { name: 'Down' }));
    act(() => {
      vi.advanceTimersByTime(50);
    });
    expect(vi.mocked(advance).mock.calls.at(-1)?.[0].mouse.want).toBe('down');
  });

  it('turns on a swipe across the maze', () => {
    vi.useFakeTimers();
    renderGame();
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    const field = screen.getByRole('group', { name: 'Crumb Chase garden' });
    const canvas = field.querySelector('canvas') as HTMLCanvasElement;

    fireEvent.pointerDown(canvas, { clientX: 100, clientY: 100 });
    fireEvent.pointerMove(canvas, { clientX: 100, clientY: 140 });
    act(() => {
      vi.advanceTimersByTime(50);
    });

    expect(vi.mocked(advance).mock.calls.at(-1)?.[0].mouse.want).toBe('down');
  });
});
