// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { GAME_PROPS_STUB } from '@/types/game.stubs';

import TightHarbour from './tight-harbour';
import { parseBoard } from './tight-harbour.logic';

/** The target needs boat A out of the exit row: one slide down, then one slide to the exit. */
const BOARD = ['......', '...A..', 'TT.A..', '...A..', '......', '......'].join('');

vi.mock('./tight-harbour.logic', async (importOriginal) => {
  const original = await importOriginal<typeof import('./tight-harbour.logic')>();

  return {
    ...original,
    createLevel: () => ({ boats: original.parseBoard(BOARD), minimumSlides: 2 }),
  };
});

afterEach(() => vi.useRealTimers());

const renderGame = (onFinish = vi.fn()) => {
  render(
    <I18nProvider>
      <TightHarbour {...GAME_PROPS_STUB} onFinish={onFinish} />
    </I18nProvider>
  );

  return onFinish;
};

const boat = (name: RegExp) => screen.getByRole('button', { name });

describe('Tight Harbour', () => {
  it('has the board loaded from the mocked level', () => {
    expect(parseBoard(BOARD)).toHaveLength(2);
  });

  it('has no accessibility violations', async () => {
    const { container } = render(
      <I18nProvider>
        <TightHarbour {...GAME_PROPS_STUB} />
      </I18nProvider>
    );

    expect(await axe(container)).toHaveNoViolations();
  });

  it('selects a boat and offers only the directions along its line', () => {
    renderGame();

    fireEvent.click(boat(/^Boat A/));

    expect(boat(/^Boat A/)).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Up' })).toBeEnabled();
    expect(screen.queryByRole('button', { name: 'Left' })).toBeNull();
  });

  it('slides with the arrow keys and counts each cell as a move', () => {
    renderGame();

    fireEvent.keyDown(boat(/^Boat A/), { key: 'ArrowDown' });

    expect(boat(/^Boat A/).getAttribute('aria-label')).toMatch(/row 3/i);
    expect(screen.getByText('Moves').nextSibling?.textContent).toBe('1');
  });

  it('ignores a slide into a wall and a key across the boat', () => {
    renderGame();

    fireEvent.keyDown(boat(/^Boat A/), { key: 'ArrowLeft' });
    fireEvent.keyDown(boat(/^Boat A/), { key: 'ArrowUp' });
    fireEvent.keyDown(boat(/^Boat A/), { key: 'ArrowUp' });

    expect(screen.getByText('Moves').nextSibling?.textContent).toBe('1');
  });

  it('shows a hint for the first step of a solution and counts it', () => {
    renderGame();

    fireEvent.click(screen.getByRole('button', { name: 'Hint' }));

    expect(boat(/^Boat A/)).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('Hints').nextSibling?.textContent).toBe('1');
  });

  it('wins once the yellow boat reaches the exit', () => {
    vi.useFakeTimers();
    const onFinish = renderGame();

    fireEvent.keyDown(boat(/^Boat A/), { key: 'ArrowDown' });
    fireEvent.keyDown(boat(/^Boat A/), { key: 'ArrowDown' });
    fireEvent.click(boat(/^Yellow boat/));

    for (let step = 0; step < 4; step++) {
      fireEvent.keyDown(boat(/^Yellow boat/), { key: 'ArrowRight' });
    }

    act(() => {
      vi.advanceTimersByTime(800);
    });

    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ outcome: 'win' }));
  });
});
