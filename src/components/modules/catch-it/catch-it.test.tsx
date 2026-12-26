// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { GAME_PROPS_STUB } from '@/types/game.stubs';

import CatchIt from './catch-it';
import { advance } from './catch-it.logic';

vi.mock('./catch-it.logic', async (importOriginal) => {
  const original = await importOriginal<typeof import('./catch-it.logic')>();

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
      <CatchIt {...GAME_PROPS_STUB} onFinish={onFinish} />
    </I18nProvider>
  );

  return onFinish;
};

const runFrames = (milliseconds: number) =>
  act(() => {
    vi.advanceTimersByTime(milliseconds);
  });

describe('CatchIt', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(
      <I18nProvider>
        <CatchIt {...GAME_PROPS_STUB} />
      </I18nProvider>
    );

    expect(await axe(container)).toHaveNoViolations();
  });

  it('waits for the start button and shows the goal', () => {
    renderGame();

    expect(screen.getByRole('button', { name: 'Start' })).toBeInTheDocument();
    expect(screen.getByText(/Score 15 to win/)).toBeInTheDocument();
  });

  it('offers left and right buttons once running, and pauses with the P key', () => {
    renderGame();
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));

    expect(screen.getByRole('button', { name: 'Left' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Right' })).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'p' });
    expect(screen.getByText('Paused')).toBeInTheDocument();
  });

  it('passes the held direction to the game, and stops when the key or button is released', () => {
    vi.useFakeTimers();
    vi.mocked(advance).mockImplementation((play) => ({ caught: [], isOver: false, play }));
    renderGame();
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));

    fireEvent.keyDown(window, { key: 'ArrowRight' });
    runFrames(50);
    expect(vi.mocked(advance).mock.lastCall?.[3]).toBe(1);

    fireEvent.keyUp(window, { key: 'ArrowRight' });
    runFrames(50);
    expect(vi.mocked(advance).mock.lastCall?.[3]).toBe(0);

    fireEvent.pointerDown(screen.getByRole('button', { name: 'Left' }));
    runFrames(50);
    expect(vi.mocked(advance).mock.lastCall?.[3]).toBe(-1);
    fireEvent.pointerUp(screen.getByRole('button', { name: 'Left' }));
    runFrames(50);
    expect(vi.mocked(advance).mock.lastCall?.[3]).toBe(0);
  });

  it('stops advancing the game while paused', () => {
    vi.useFakeTimers();
    vi.mocked(advance).mockImplementation((play) => ({ caught: [], isOver: false, play }));
    renderGame();
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    runFrames(100);
    const callsWhileRunning = vi.mocked(advance).mock.calls.length;
    expect(callsWhileRunning).toBeGreaterThan(0);

    fireEvent.keyDown(window, { key: 'Escape' });
    runFrames(200);

    expect(vi.mocked(advance).mock.calls.length).toBe(callsWhileRunning);
  });

  it('reports a loss when the lives run out below the goal', () => {
    vi.useFakeTimers();
    const onFinish = renderGame();
    vi.mocked(advance).mockImplementation((play) => ({
      caught: [],
      isOver: true,
      play: { ...play, lives: 0, score: 4 },
    }));

    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    runFrames(100);
    runFrames(800);

    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ outcome: 'lose' }));
    expect(screen.getByText('Out of lives. You scored 4.')).toBeInTheDocument();
  });

  it('reports a win at the goal and saves the best score', () => {
    vi.useFakeTimers();
    const onFinish = renderGame();
    vi.mocked(advance).mockImplementation((play) => ({
      caught: [],
      isOver: true,
      play: { ...play, lives: 0, score: 16 },
    }));

    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    runFrames(100);
    runFrames(800);

    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ outcome: 'win' }));
    expect(window.localStorage.getItem('bentolino:best:catch-it:easy')).toBe('16');
  });

  it('does not report twice when frames keep arriving after the end', () => {
    vi.useFakeTimers();
    const onFinish = renderGame();
    vi.mocked(advance).mockImplementation((play) => ({ caught: [], isOver: true, play }));

    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    runFrames(1000);

    expect(onFinish).toHaveBeenCalledTimes(1);
  });
});
