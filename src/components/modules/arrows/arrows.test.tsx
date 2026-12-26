// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { GAME_PROPS_STUB } from '@/types/game.stubs';

import type { Arrow, Puzzle } from './arrows.logic';

import Arrows from './arrows';

const arrow = (id: number, cells: [number, number][], direction: Arrow['direction']): Arrow => ({
  cells: cells.map(([row, column]) => ({ column, row })),
  direction,
  id,
});

/** The first arrow points left into the second one, which points down and is free. */
const PUZZLE: Puzzle = {
  arrows: [
    arrow(
      0,
      [
        [0, 3],
        [0, 2],
      ],
      'left'
    ),
    arrow(
      1,
      [
        [0, 0],
        [1, 0],
      ],
      'down'
    ),
  ],
  size: 4,
};

vi.mock('./arrows.logic', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./arrows.logic')>()),
  createPuzzle: () => PUZZLE,
}));

afterEach(() => vi.useRealTimers());

const renderGame = (onFinish = vi.fn()) => {
  render(
    <I18nProvider>
      <Arrows {...GAME_PROPS_STUB} onFinish={onFinish} />
    </I18nProvider>
  );

  return onFinish;
};

const arrowButton = (number: number) =>
  screen.getByRole('button', { name: new RegExp(`^Arrow ${number},`) });

describe('Arrows', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(
      <I18nProvider>
        <Arrows {...GAME_PROPS_STUB} />
      </I18nProvider>
    );

    expect(await axe(container)).toHaveNoViolations();
  });

  it('names each arrow by its direction', () => {
    renderGame();

    expect(arrowButton(1)).toHaveAccessibleName('Arrow 1, pointing left');
    expect(arrowButton(2)).toHaveAccessibleName('Arrow 2, pointing down');
  });

  it('keeps a blocked arrow in place and says why', () => {
    renderGame();

    fireEvent.click(arrowButton(1));

    expect(screen.getByText(/Something is in the way/)).toBeInTheDocument();
    expect(arrowButton(1)).toBeInTheDocument();
  });

  it('lets an arrow leave once nothing is in front of it, and wins when all are out', () => {
    vi.useFakeTimers();
    const onFinish = renderGame();

    fireEvent.click(arrowButton(2));
    expect(screen.queryByRole('button', { name: /^Arrow 2,/ })).not.toBeInTheDocument();
    fireEvent.keyDown(arrowButton(1), { key: 'Enter' });
    act(() => {
      vi.advanceTimersByTime(2000);
    });

    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ outcome: 'win' }));
  });

  it('can show an arrow that can leave', () => {
    renderGame();

    fireEvent.click(screen.getByRole('button', { name: 'Hint' }));

    expect(arrowButton(2).getAttribute('class')).toContain('hinted');
  });

  it('offers a grid size setting', () => {
    renderGame();

    expect(screen.getByRole('combobox', { name: 'Grid size' })).toBeInTheDocument();
  });
});
