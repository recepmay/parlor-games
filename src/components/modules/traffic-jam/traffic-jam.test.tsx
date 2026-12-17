// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { GAME_PROPS_STUB } from '@/types/game.stubs';

import TrafficJam from './traffic-jam';
import { parseBoard } from './traffic-jam.logic';

/** The target needs car A out of the exit row: one slide down, then one slide to the exit. */
const BOARD = ['......', '...A..', 'TT.A..', '...A..', '......', '......'].join('');

vi.mock('./traffic-jam.logic', async (importOriginal) => {
  const original = await importOriginal<typeof import('./traffic-jam.logic')>();
  return {
    ...original,
    createLevel: () => ({ minimumSlides: 2, vehicles: original.parseBoard(BOARD) }),
  };
});

afterEach(() => vi.useRealTimers());

const renderGame = (onFinish = vi.fn()) => {
  render(
    <I18nProvider>
      <TrafficJam {...GAME_PROPS_STUB} onFinish={onFinish} />
    </I18nProvider>
  );
  return onFinish;
};

const vehicle = (name: RegExp) => screen.getByRole('button', { name });

describe('Traffic Jam', () => {
  it('has the board loaded from the mocked level', () => {
    expect(parseBoard(BOARD)).toHaveLength(2);
  });

  it('has no accessibility violations', async () => {
    const { container } = render(
      <I18nProvider>
        <TrafficJam {...GAME_PROPS_STUB} />
      </I18nProvider>
    );

    expect(await axe(container)).toHaveNoViolations();
  });

  it('selects a car and offers only the directions along its line', () => {
    renderGame();

    fireEvent.click(vehicle(/^Car A/));

    expect(vehicle(/^Car A/)).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Up' })).toBeEnabled();
    expect(screen.queryByRole('button', { name: 'Left' })).toBeNull();
  });

  it('slides with the arrow keys and counts each cell as a move', () => {
    renderGame();

    fireEvent.keyDown(vehicle(/^Car A/), { key: 'ArrowDown' });

    expect(vehicle(/^Car A/).getAttribute('aria-label')).toMatch(/row 3/i);
    expect(screen.getByText('Moves').nextSibling?.textContent).toBe('1');
  });

  it('ignores a slide into a wall and a key across the car', () => {
    renderGame();

    fireEvent.keyDown(vehicle(/^Car A/), { key: 'ArrowLeft' });
    fireEvent.keyDown(vehicle(/^Car A/), { key: 'ArrowUp' });
    fireEvent.keyDown(vehicle(/^Car A/), { key: 'ArrowUp' });

    expect(screen.getByText('Moves').nextSibling?.textContent).toBe('1');
  });

  it('shows a hint for the first step of a solution and counts it', () => {
    renderGame();

    fireEvent.click(screen.getByRole('button', { name: 'Hint' }));

    expect(vehicle(/^Car A/)).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('Hints').nextSibling?.textContent).toBe('1');
  });

  it('wins once the red car reaches the exit', () => {
    vi.useFakeTimers();
    const onFinish = renderGame();

    fireEvent.keyDown(vehicle(/^Car A/), { key: 'ArrowDown' });
    fireEvent.keyDown(vehicle(/^Car A/), { key: 'ArrowDown' });
    fireEvent.click(vehicle(/^Red car/));
    for (let step = 0; step < 4; step++) {
      fireEvent.keyDown(vehicle(/^Red car/), { key: 'ArrowRight' });
    }
    act(() => {
      vi.advanceTimersByTime(800);
    });

    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ outcome: 'win' }));
  });
});
