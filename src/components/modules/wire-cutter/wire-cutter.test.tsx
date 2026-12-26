// @vitest-environment jsdom
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { GAME_PROPS_STUB } from '@/types/game.stubs';

import WireCutter from './wire-cutter';

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(Math, 'random').mockReturnValue(0.42);
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const renderGame = (onFinish = vi.fn()) => {
  render(
    <I18nProvider>
      <WireCutter {...GAME_PROPS_STUB} difficulty="easy" mode="solo" onFinish={onFinish} />
    </I18nProvider>
  );

  return onFinish;
};

const wires = () => within(screen.getByRole('group', { name: 'Wires' })).getAllByRole('button');

describe('WireCutter', () => {
  it('has no accessibility violations', async () => {
    vi.useRealTimers();

    const { container } = render(
      <I18nProvider>
        <WireCutter {...GAME_PROPS_STUB} difficulty="easy" mode="solo" />
      </I18nProvider>
    );

    expect(await axe(container)).toHaveNoViolations();
  });

  it('shows the clues and four wires on the easy level', () => {
    renderGame();

    expect(wires()).toHaveLength(4);
    expect(screen.getAllByRole('listitem').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('Bomb 1 of 5')).toBeInTheDocument();
  });

  it('counts the clock down every second, and sets the bomb off at zero', () => {
    renderGame();
    expect(screen.getByRole('timer')).toHaveTextContent('75 seconds left');

    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(screen.getByRole('timer')).toHaveTextContent('72 seconds left');

    act(() => {
      vi.advanceTimersByTime(80_000);
    });
    expect(screen.getByText('Boom. The bomb went off.')).toBeInTheDocument();
    expect(wires().every((wire) => (wire as HTMLButtonElement).disabled)).toBe(true);
  });

  it('gives exactly one wire that defuses the bomb, and the others cost time', () => {
    renderGame();
    let defusedCount = 0;

    for (const wire of wires()) {
      if ((wire as HTMLButtonElement).disabled) break;
      fireEvent.click(wire);
      if (screen.queryByText('Defused! Well read.')) defusedCount += 1;
    }

    expect(defusedCount).toBe(1);
  });

  it('moves to the next bomb with a fresh clock', () => {
    renderGame();

    for (const wire of wires()) {
      if ((wire as HTMLButtonElement).disabled) break;
      fireEvent.click(wire);
    }

    // Either the bomb was defused or it exploded; both offer the next bomb.
    fireEvent.click(screen.getByRole('button', { name: 'Next bomb' }));

    expect(screen.getByText('Bomb 2 of 5')).toBeInTheDocument();
    expect(screen.getByRole('timer')).toHaveTextContent('75 seconds left');
  });

  it('reports a result after the last bomb', () => {
    const onFinish = renderGame();

    for (let bomb = 1; bomb <= 5; bomb++) {
      act(() => {
        vi.advanceTimersByTime(80_000);
      });
      fireEvent.click(
        screen.getByRole('button', { name: bomb === 5 ? 'See result' : 'Next bomb' })
      );
    }

    act(() => {
      vi.advanceTimersByTime(2000);
    });

    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish.mock.calls[0]?.[0].outcome).toBe('lose');
  });
});
