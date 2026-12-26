// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { GAME_PROPS_STUB } from '@/types/game.stubs';

import BusyCrossing from './busy-crossing';
import { advance, hop } from './busy-crossing.logic';

vi.mock('./busy-crossing.logic', async (importOriginal) => {
  const original = await importOriginal<typeof import('./busy-crossing.logic')>();

  return { ...original, advance: vi.fn(original.advance), hop: vi.fn(original.hop) };
});

beforeAll(() => {
  HTMLCanvasElement.prototype.getContext = () => null;
});

beforeEach(() => window.localStorage.clear());

afterEach(() => {
  vi.useRealTimers();
  vi.mocked(advance).mockReset();
  vi.mocked(hop).mockReset();
});

const renderGame = (onFinish = vi.fn()) => {
  render(
    <I18nProvider>
      <BusyCrossing {...GAME_PROPS_STUB} onFinish={onFinish} />
    </I18nProvider>
  );
  fireEvent.click(screen.getByRole('button', { name: 'Start' }));

  return onFinish;
};

const field = () =>
  screen
    .getByRole('group', { name: 'Busy Crossing play area' })
    .querySelector('canvas') as HTMLCanvasElement;

const swipe = (from: [number, number], to: [number, number]) => {
  fireEvent.pointerDown(field(), { clientX: from[0], clientY: from[1] });
  fireEvent.pointerUp(field(), { clientX: to[0], clientY: to[1] });
};

const lastDirection = () => vi.mocked(hop).mock.calls.at(-1)?.[1];

describe('BusyCrossing', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(
      <I18nProvider>
        <BusyCrossing {...GAME_PROPS_STUB} />
      </I18nProvider>
    );

    expect(await axe(container)).toHaveNoViolations();
  });

  it('shows the goal and waits for the start button', () => {
    render(
      <I18nProvider>
        <BusyCrossing {...GAME_PROPS_STUB} />
      </I18nProvider>
    );

    expect(screen.getByText('Press Start. Reach row 15 to win.')).toBeInTheDocument();
  });

  it('hops with the arrow keys, W A S D and the buttons', () => {
    vi.mocked(hop).mockImplementation((play) => ({ events: [], play }));
    renderGame();

    fireEvent.keyDown(window, { key: 'ArrowUp' });
    expect(lastDirection()).toBe('up');
    fireEvent.keyDown(window, { key: 'a' });
    expect(lastDirection()).toBe('left');
    fireEvent.keyDown(window, { key: 'S' });
    expect(lastDirection()).toBe('down');
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(lastDirection()).toBe('right');
    fireEvent.keyDown(window, { key: 'w', repeat: true });
    expect(hop).toHaveBeenCalledTimes(4);

    fireEvent.click(screen.getByRole('button', { name: 'Forward' }));
    expect(lastDirection()).toBe('up');
    fireEvent.click(screen.getByRole('button', { name: 'Left' }));
    expect(lastDirection()).toBe('left');
  });

  it('hops by swipe, and forward by tap', () => {
    vi.mocked(hop).mockImplementation((play) => ({ events: [], play }));
    renderGame();

    swipe([100, 100], [180, 105]);
    expect(lastDirection()).toBe('right');
    swipe([100, 100], [20, 98]);
    expect(lastDirection()).toBe('left');
    swipe([100, 100], [102, 190]);
    expect(lastDirection()).toBe('down');
    swipe([100, 100], [98, 20]);
    expect(lastDirection()).toBe('up');
    swipe([100, 100], [101, 101]);
    expect(lastDirection()).toBe('up');
    expect(hop).toHaveBeenCalledTimes(5);
  });

  it('does not hop while paused', () => {
    vi.mocked(hop).mockImplementation((play) => ({ events: [], play }));
    renderGame();
    fireEvent.keyDown(window, { key: 'Escape' });

    fireEvent.keyDown(window, { key: 'ArrowUp' });
    swipe([100, 100], [100, 20]);

    expect(hop).not.toHaveBeenCalled();
  });

  it('shows the rows reached and loses when the hedgehog is run over', () => {
    vi.useFakeTimers();
    const onFinish = renderGame();
    vi.mocked(hop).mockImplementation((play) => ({
      events: ['advanced'],
      play: { ...play, furthestRow: 6 },
    }));
    fireEvent.keyDown(window, { key: 'ArrowUp' });
    expect(screen.getByText('Rows').nextSibling?.textContent).toBe('6');

    vi.mocked(hop).mockImplementation((play) => ({
      events: ['advanced', 'crashed'],
      play: { ...play, furthestRow: 7, status: 'lost' },
    }));
    fireEvent.keyDown(window, { key: 'ArrowUp' });
    act(() => {
      vi.advanceTimersByTime(800);
    });

    expect(screen.getByText('Run over at row 7.')).toBeInTheDocument();
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ outcome: 'lose' }));
    expect(window.localStorage.getItem('bentolino:best:busy-crossing:easy')).toBe('7');
  });

  it('loses in the water or off the side when the world moves, and says which', () => {
    vi.useFakeTimers();
    const onFinish = renderGame();
    vi.mocked(advance).mockImplementation((play) => ({
      events: ['drowned'],
      play: { ...play, status: 'lost' },
    }));

    act(() => {
      vi.advanceTimersByTime(100);
    });
    act(() => {
      vi.advanceTimersByTime(800);
    });

    expect(screen.getByText('Fell in the water at row 0.')).toBeInTheDocument();
    expect(onFinish).toHaveBeenCalledTimes(1);
  });

  it('wins on reaching the goal row', () => {
    vi.useFakeTimers();
    const onFinish = renderGame();
    vi.mocked(hop).mockImplementation((play) => ({
      events: ['advanced'],
      play: { ...play, furthestRow: 15 },
    }));

    fireEvent.keyDown(window, { key: 'ArrowUp' });
    act(() => {
      vi.advanceTimersByTime(800);
    });

    expect(screen.getByText('Made it! 15 rows.')).toBeInTheDocument();
    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ outcome: 'win' }));
    expect(onFinish).toHaveBeenCalledTimes(1);
  });
});
