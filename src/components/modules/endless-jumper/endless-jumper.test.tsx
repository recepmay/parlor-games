// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { GAME_PROPS_STUB } from '@/types/game.stubs';

import EndlessJumper from './endless-jumper';
import { advance } from './endless-jumper.logic';

vi.mock('./endless-jumper.logic', async (importOriginal) => {
  const original = await importOriginal<typeof import('./endless-jumper.logic')>();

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
      <EndlessJumper {...GAME_PROPS_STUB} onFinish={onFinish} />
    </I18nProvider>
  );

  return onFinish;
};

const runFrames = (milliseconds: number) =>
  act(() => {
    vi.advanceTimersByTime(milliseconds);
  });

const startGame = () => fireEvent.click(screen.getByRole('button', { name: 'Start' }));

const keepPlaying = () =>
  vi.mocked(advance).mockImplementation((play) => ({ bounced: false, isOver: false, play }));

const lastDirection = () => vi.mocked(advance).mock.lastCall?.[3];

describe('EndlessJumper', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(
      <I18nProvider>
        <EndlessJumper {...GAME_PROPS_STUB} />
      </I18nProvider>
    );

    expect(await axe(container)).toHaveNoViolations();
  });

  it('waits for the start button and shows the goal', () => {
    renderGame();

    expect(screen.getByRole('button', { name: 'Start' })).toBeInTheDocument();
    expect(screen.getByText(/Climb to 100 to win/)).toBeInTheDocument();
  });

  it('steers with the keyboard and stops when the key is released', () => {
    vi.useFakeTimers();
    keepPlaying();
    renderGame();
    startGame();

    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    runFrames(50);
    expect(lastDirection()).toBe(-1);
    fireEvent.keyUp(window, { key: 'ArrowLeft' });
    runFrames(50);
    expect(lastDirection()).toBe(0);

    fireEvent.keyDown(window, { key: 'd' });
    runFrames(50);
    expect(lastDirection()).toBe(1);
  });

  it('steers with the on-screen buttons while they are held', () => {
    vi.useFakeTimers();
    keepPlaying();
    renderGame();
    startGame();

    fireEvent.pointerDown(screen.getByRole('button', { name: 'Right' }));
    runFrames(50);
    expect(lastDirection()).toBe(1);
    fireEvent.pointerUp(screen.getByRole('button', { name: 'Right' }));
    runFrames(50);
    expect(lastDirection()).toBe(0);

    fireEvent.pointerDown(screen.getByRole('button', { name: 'Left' }));
    runFrames(50);
    expect(lastDirection()).toBe(-1);
    fireEvent.pointerLeave(screen.getByRole('button', { name: 'Left' }));
    runFrames(50);
    expect(lastDirection()).toBe(0);
  });

  it('steers by holding the left or right half of the field', () => {
    vi.useFakeTimers();
    keepPlaying();
    renderGame();
    startGame();

    const field = screen
      .getByLabelText('Endless Jumper play field')
      .querySelector('canvas') as HTMLCanvasElement;

    // jsdom lays nothing out, so the field is given a size.
    vi.spyOn(field, 'getBoundingClientRect').mockReturnValue({
      bottom: 480,
      height: 480,
      left: 0,
      right: 300,
      toJSON: () => ({}),
      top: 0,
      width: 300,
      x: 0,
      y: 0,
    });

    const press = (type: 'pointerdown' | 'pointerup', clientX: number) =>
      act(() => {
        field.dispatchEvent(new MouseEvent(type, { bubbles: true, clientX, clientY: 100 }));
      });

    press('pointerdown', 40);
    runFrames(50);
    expect(lastDirection()).toBe(-1);
    press('pointerup', 40);
    runFrames(50);
    expect(lastDirection()).toBe(0);

    press('pointerdown', 260);
    runFrames(50);
    expect(lastDirection()).toBe(1);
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

  it('reports a loss when the player falls below the goal', () => {
    vi.useFakeTimers();
    const onFinish = renderGame();
    vi.mocked(advance).mockImplementation((play) => ({
      bounced: false,
      isOver: true,
      play: { ...play, height: 30 },
    }));
    startGame();
    runFrames(100);
    runFrames(800);

    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ outcome: 'lose' }));
    expect(screen.getByText('You fell. You climbed 30.')).toBeInTheDocument();
  });

  it('reports a win at the goal height and saves the best height', () => {
    vi.useFakeTimers();
    const onFinish = renderGame();
    vi.mocked(advance).mockImplementation((play) => ({
      bounced: false,
      isOver: true,
      play: { ...play, height: 120 },
    }));
    startGame();
    runFrames(100);
    runFrames(800);

    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ outcome: 'win' }));
    expect(window.localStorage.getItem('bentolino:best:endless-jumper:easy')).toBe('120');
  });

  it('does not report twice when frames keep arriving after the fall', () => {
    vi.useFakeTimers();
    const onFinish = renderGame();
    vi.mocked(advance).mockImplementation((play) => ({ bounced: false, isOver: true, play }));
    startGame();
    runFrames(1000);

    expect(onFinish).toHaveBeenCalledTimes(1);
  });
});
