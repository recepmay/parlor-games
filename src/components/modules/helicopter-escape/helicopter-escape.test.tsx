// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { GAME_PROPS_STUB } from '@/types/game.stubs';

import HelicopterEscape from './helicopter-escape';
import { advance } from './helicopter-escape.logic';

vi.mock('./helicopter-escape.logic', async (importOriginal) => {
  const original = await importOriginal<typeof import('./helicopter-escape.logic')>();

  return { ...original, advance: vi.fn(original.advance) };
});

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
      <HelicopterEscape {...GAME_PROPS_STUB} onFinish={onFinish} />
    </I18nProvider>
  );
  fireEvent.click(screen.getByRole('button', { name: 'Start' }));

  return onFinish;
};

const field = () =>
  screen
    .getByRole('group', { name: 'Helicopter Escape play area' })
    .querySelector('canvas') as HTMLCanvasElement;

/** What the game was holding at the start of the most recent frame. */
const lastHolding = () => vi.mocked(advance).mock.calls.at(-1)?.[0].holding;

const runOneFrame = () => {
  act(() => {
    vi.advanceTimersByTime(20);
  });
};

describe('HelicopterEscape', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(
      <I18nProvider>
        <HelicopterEscape {...GAME_PROPS_STUB} />
      </I18nProvider>
    );

    expect(await axe(container)).toHaveNoViolations();
  });

  it('shows the goal and waits for the start button', () => {
    render(
      <I18nProvider>
        <HelicopterEscape {...GAME_PROPS_STUB} />
      </I18nProvider>
    );

    expect(screen.getByText('Press Start. Fly 300 m to escape.')).toBeInTheDocument();
  });

  it('climbs while a key is held and drops when it is released', () => {
    vi.useFakeTimers();
    renderGame();

    fireEvent.keyDown(window, { key: ' ' });
    runOneFrame();
    expect(lastHolding()).toBe(true);

    fireEvent.keyUp(window, { key: ' ' });
    runOneFrame();
    expect(lastHolding()).toBe(false);
  });

  it('climbs while the field or the Rise button is pressed', () => {
    vi.useFakeTimers();
    renderGame();

    fireEvent.pointerDown(field());
    runOneFrame();
    expect(lastHolding()).toBe(true);
    fireEvent.pointerUp(field());
    runOneFrame();
    expect(lastHolding()).toBe(false);

    const rise = screen.getByRole('button', { name: 'Rise' });
    fireEvent.pointerDown(rise);
    runOneFrame();
    expect(lastHolding()).toBe(true);
    fireEvent.pointerLeave(rise);
    runOneFrame();
    expect(lastHolding()).toBe(false);
  });

  it('lets go of the controls when the game is paused', () => {
    vi.useFakeTimers();
    renderGame();
    fireEvent.keyDown(window, { key: 'ArrowUp' });
    runOneFrame();

    fireEvent.keyDown(window, { key: 'Escape' });
    fireEvent.keyDown(window, { key: 'Escape' });
    runOneFrame();

    expect(lastHolding()).toBe(false);
  });

  it('shows the distance flown and ends in a loss on a crash', () => {
    vi.useFakeTimers();
    const onFinish = renderGame();
    vi.mocked(advance).mockImplementation((play) => ({
      events: [],
      play: { ...play, scroll: 1200 },
    }));
    runOneFrame();
    expect(screen.getByText('Metres').nextSibling?.textContent).toBe('120 m');

    vi.mocked(advance).mockImplementation((play) => ({
      events: ['crashed'],
      play: { ...play, scroll: 1250, status: 'lost' },
    }));
    runOneFrame();
    act(() => {
      vi.advanceTimersByTime(800);
    });

    expect(screen.getByText('Crashed after 125 m.')).toBeInTheDocument();
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ outcome: 'lose' }));
    expect(window.localStorage.getItem('bentolino:best:helicopter-escape:easy')).toBe('125');
  });

  it('wins when the goal distance is reached', () => {
    vi.useFakeTimers();
    const onFinish = renderGame();
    vi.mocked(advance).mockImplementation((play) => ({
      events: [],
      play: { ...play, scroll: 3010 },
    }));

    runOneFrame();
    act(() => {
      vi.advanceTimersByTime(800);
    });

    expect(screen.getByText('Escaped after 301 m!')).toBeInTheDocument();
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ outcome: 'win' }));
  });
});
