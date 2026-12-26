// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { GAME_PROPS_STUB } from '@/types/game.stubs';

import TapTheTiles from './tap-the-tiles';
import { advance } from './tap-the-tiles.logic';

vi.mock('./tap-the-tiles.logic', async (importOriginal) => {
  const original = await importOriginal<typeof import('./tap-the-tiles.logic')>();

  return {
    ...original,
    advance: vi.fn(original.advance),
    // The lowest row has its tile in the third column, the one above it in the first.
    newPlay: () => ({
      failure: null,
      rows: [
        { column: 2, tapped: false, y: 200 },
        { column: 0, tapped: false, y: 80 },
      ],
      score: 0,
      status: 'playing' as const,
    }),
  };
});

beforeAll(() => {
  HTMLCanvasElement.prototype.getContext = () => null;
  HTMLElement.prototype.getBoundingClientRect = () =>
    ({ bottom: 480, height: 480, left: 0, right: 320, top: 0, width: 320, x: 0, y: 0 }) as DOMRect;
});

beforeEach(() => window.localStorage.clear());

afterEach(() => {
  vi.useRealTimers();
  vi.mocked(advance).mockReset();
});

const renderGame = (onFinish = vi.fn()) => {
  render(
    <I18nProvider>
      <TapTheTiles {...GAME_PROPS_STUB} onFinish={onFinish} />
    </I18nProvider>
  );
  fireEvent.click(screen.getByRole('button', { name: 'Start' }));

  return onFinish;
};

const canvas = () =>
  screen
    .getByRole('group', { name: 'Tap the Tiles play area' })
    .querySelector('canvas') as HTMLCanvasElement;

const score = () => screen.getByText('Score').nextSibling?.textContent;

describe('TapTheTiles', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(
      <I18nProvider>
        <TapTheTiles {...GAME_PROPS_STUB} />
      </I18nProvider>
    );

    expect(await axe(container)).toHaveNoViolations();
  });

  it('shows the goal and waits for the start button', () => {
    render(
      <I18nProvider>
        <TapTheTiles {...GAME_PROPS_STUB} />
      </I18nProvider>
    );

    expect(screen.getByText('Press Start. Tap 30 tiles to win.')).toBeInTheDocument();
  });

  it('scores a tap on a bright tile with the mouse or a finger', () => {
    renderGame();

    fireEvent.pointerDown(canvas(), { clientX: 200, clientY: 250 });

    expect(score()).toBe('1');
  });

  it('scores the right key and ends the game on the wrong one', () => {
    vi.useFakeTimers();
    const onFinish = renderGame();

    fireEvent.keyDown(window, { key: 'j' });
    expect(score()).toBe('1');
    fireEvent.keyDown(window, { key: 'f' });
    act(() => {
      vi.advanceTimersByTime(800);
    });

    expect(screen.getByText('There was no tile there. 1 tile.')).toBeInTheDocument();
    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ outcome: 'lose' }));
  });

  it('ends the game on a tap on an empty place', () => {
    vi.useFakeTimers();
    const onFinish = renderGame();

    fireEvent.pointerDown(canvas(), { clientX: 20, clientY: 250 });
    act(() => {
      vi.advanceTimersByTime(800);
    });

    expect(onFinish).toHaveBeenCalledTimes(1);
  });

  it('ends the game when a bright tile is missed', () => {
    vi.useFakeTimers();
    const onFinish = renderGame();
    vi.mocked(advance).mockImplementation((play) => ({
      events: ['missed'],
      play: { ...play, failure: { column: 2, kind: 'missed', y: 400 }, score: 4, status: 'lost' },
    }));

    act(() => {
      vi.advanceTimersByTime(100);
    });
    act(() => {
      vi.advanceTimersByTime(800);
    });

    expect(screen.getByText('A tile got away. 0 tiles.')).toBeInTheDocument();
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(window.localStorage.getItem('bentolino:best:tap-the-tiles:easy')).toBe('4');
  });

  it('ignores taps while paused', () => {
    renderGame();
    fireEvent.keyDown(window, { key: 'Escape' });

    fireEvent.pointerDown(canvas(), { clientX: 200, clientY: 250 });

    expect(score()).toBe('0');
  });
});
