// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { GAME_PROPS_STUB } from '@/types/game.stubs';

import FallingColors from './falling-colors';
import { advance, hardDrop, movePair, rotatePair } from './falling-colors.logic';

vi.mock('./falling-colors.logic', async (importOriginal) => {
  const original = await importOriginal<typeof import('./falling-colors.logic')>();

  return {
    ...original,
    advance: vi.fn(original.advance),
    hardDrop: vi.fn(original.hardDrop),
    movePair: vi.fn(original.movePair),
    rotatePair: vi.fn(original.rotatePair),
  };
});

// jsdom has no canvas, so drawing is skipped. The game rules are covered in the logic tests.
beforeAll(() => {
  HTMLCanvasElement.prototype.getContext = () => null;
});

beforeEach(() => window.localStorage.clear());

afterEach(() => {
  vi.useRealTimers();
  vi.mocked(advance).mockReset();
  vi.mocked(hardDrop).mockClear();
  vi.mocked(movePair).mockClear();
  vi.mocked(rotatePair).mockClear();
});

const renderGame = (onFinish = vi.fn()) => {
  render(
    <I18nProvider>
      <FallingColors {...GAME_PROPS_STUB} onFinish={onFinish} />
    </I18nProvider>
  );

  return onFinish;
};

const runFrames = (milliseconds: number) =>
  act(() => {
    vi.advanceTimersByTime(milliseconds);
  });

/** jsdom has no pointer events with coordinates, so they are made from mouse events. */
const dispatchPointer = (
  element: HTMLElement,
  type: 'pointerdown' | 'pointerup',
  clientX: number,
  clientY: number
) =>
  act(() => {
    element.dispatchEvent(new MouseEvent(type, { bubbles: true, clientX, clientY }));
  });

const startGame = () => fireEvent.click(screen.getByRole('button', { name: 'Start' }));
const keepPlaying = () => vi.mocked(advance).mockImplementation((play) => play);

describe('FallingColors', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(
      <I18nProvider>
        <FallingColors {...GAME_PROPS_STUB} />
      </I18nProvider>
    );

    expect(await axe(container)).toHaveNoViolations();
  });

  it('waits for the start button and shows the goal', () => {
    renderGame();

    expect(screen.getByRole('button', { name: 'Start' })).toBeInTheDocument();
    expect(screen.getByText(/Score 300 to win/)).toBeInTheDocument();
  });

  it('offers move, turn and drop buttons once running', () => {
    keepPlaying();
    renderGame();
    startGame();
    fireEvent.click(screen.getByRole('button', { name: 'Left' }));
    fireEvent.click(screen.getByRole('button', { name: 'Right' }));
    fireEvent.click(screen.getByRole('button', { name: 'Turn' }));
    fireEvent.click(screen.getByRole('button', { name: 'Drop' }));

    expect(movePair).toHaveBeenCalledWith(expect.anything(), -1);
    expect(movePair).toHaveBeenCalledWith(expect.anything(), 1);
    expect(rotatePair).toHaveBeenCalledTimes(1);
    expect(hardDrop).toHaveBeenCalledTimes(1);
  });

  it('plays with the keyboard: move, turn, soft drop and hard drop', () => {
    vi.useFakeTimers();
    keepPlaying();
    renderGame();
    startGame();

    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    fireEvent.keyDown(window, { key: 'd' });
    fireEvent.keyDown(window, { key: 'ArrowUp' });
    fireEvent.keyDown(window, { key: ' ' });
    expect(movePair).toHaveBeenCalledTimes(2);
    expect(rotatePair).toHaveBeenCalledTimes(1);
    expect(hardDrop).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(window, { key: 'ArrowDown' });
    runFrames(50);
    expect(vi.mocked(advance).mock.lastCall?.[3]).toBe(true);
    fireEvent.keyUp(window, { key: 'ArrowDown' });
    runFrames(50);
    expect(vi.mocked(advance).mock.lastCall?.[3]).toBe(false);
  });

  it('does not turn again when the key is held down', () => {
    keepPlaying();
    renderGame();
    startGame();
    fireEvent.keyDown(window, { key: 'ArrowUp', repeat: true });

    expect(rotatePair).not.toHaveBeenCalled();
  });

  it('turns on a tap and moves on a swipe', () => {
    keepPlaying();
    renderGame();
    startGame();

    const field = screen
      .getByLabelText('Falling Colors play field')
      .querySelector('canvas') as HTMLCanvasElement;

    dispatchPointer(field, 'pointerdown', 100, 100);
    dispatchPointer(field, 'pointerup', 102, 101);
    expect(rotatePair).toHaveBeenCalledTimes(1);

    dispatchPointer(field, 'pointerdown', 100, 100);
    dispatchPointer(field, 'pointerup', 160, 105);
    expect(movePair).toHaveBeenLastCalledWith(expect.anything(), 1);

    dispatchPointer(field, 'pointerdown', 100, 100);
    dispatchPointer(field, 'pointerup', 100, 200);
    expect(hardDrop).toHaveBeenCalledTimes(1);
  });

  it('pauses with the P key and stops advancing while paused', () => {
    vi.useFakeTimers();
    keepPlaying();
    renderGame();
    startGame();
    runFrames(100);
    const callsWhileRunning = vi.mocked(advance).mock.calls.length;
    expect(callsWhileRunning).toBeGreaterThan(0);

    fireEvent.keyDown(window, { key: 'p' });
    expect(screen.getByText('Paused')).toBeInTheDocument();
    runFrames(200);

    expect(vi.mocked(advance).mock.calls.length).toBe(callsWhileRunning);
  });

  it('reports a loss when the stack reaches the top', () => {
    vi.useFakeTimers();
    const onFinish = renderGame();
    vi.mocked(advance).mockImplementation((play) => ({ ...play, score: 40, status: 'lost' }));
    startGame();
    runFrames(100);
    runFrames(800);

    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ outcome: 'lose' }));
    expect(screen.getByText('The stack reached the top. You scored 40.')).toBeInTheDocument();
  });

  it('reports a win at the goal and saves the best score', () => {
    vi.useFakeTimers();
    const onFinish = renderGame();
    vi.mocked(advance).mockImplementation((play) => ({ ...play, score: 310, status: 'won' }));
    startGame();
    runFrames(100);
    runFrames(800);

    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ outcome: 'win' }));
    expect(window.localStorage.getItem('bentolino:best:falling-colors:easy')).toBe('310');
  });

  it('does not report twice when frames keep arriving after the end', () => {
    vi.useFakeTimers();
    const onFinish = renderGame();
    vi.mocked(advance).mockImplementation((play) => ({ ...play, status: 'lost' }));
    startGame();
    runFrames(1000);

    expect(onFinish).toHaveBeenCalledTimes(1);
  });
});
