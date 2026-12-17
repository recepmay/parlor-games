// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { GAME_PROPS_STUB } from '@/types/game.stubs';

import FiveInARow from './five-in-a-row';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

const renderGame = (onFinish = vi.fn()) => {
  render(
    <I18nProvider>
      <FiveInARow {...GAME_PROPS_STUB} mode="local" onFinish={onFinish} />
    </I18nProvider>
  );
  return onFinish;
};

const point = (row: number, column: number) =>
  screen.getByRole('button', { name: new RegExp(`^Row ${row}, column ${column}:`) });

describe('FiveInARow', () => {
  it('has no accessibility violations', async () => {
    vi.useRealTimers();
    const { container } = render(
      <I18nProvider>
        <FiveInARow {...GAME_PROPS_STUB} mode="local" />
      </I18nProvider>
    );

    expect(await axe(container)).toHaveNoViolations();
  });

  it('shows whose turn it is and changes it after each stone', () => {
    renderGame();
    expect(screen.getByText('Player 1 to play.')).toBeInTheDocument();

    fireEvent.click(point(7, 7));

    expect(screen.getByText('Player 2 to play.')).toBeInTheDocument();
    expect(point(7, 7)).toHaveAccessibleName('Row 7, column 7: Player 1 stone');
  });

  it('refuses a taken point with a message and keeps the turn', () => {
    renderGame();
    fireEvent.click(point(7, 7));

    fireEvent.click(point(7, 7));

    expect(screen.getByText('That point is taken.')).toBeInTheDocument();
    expect(point(7, 7)).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(point(1, 1));
    expect(screen.getByText('Player 1 to play.')).toBeInTheDocument();
  });

  it('is one tab stop, with the arrow keys moving between points', () => {
    renderGame();
    const first = point(1, 1);
    first.focus();

    fireEvent.keyDown(first, { key: 'ArrowRight' });

    expect(document.activeElement).toBe(point(1, 2));
    expect(screen.getAllByRole('button').filter((button) => button.tabIndex === 0)).toHaveLength(1);
  });

  it('reports a win for player 1 once five in a row are down, and then accepts no more stones', () => {
    const onFinish = renderGame();
    for (let column = 1; column <= 5; column++) {
      fireEvent.click(point(1, column));
      if (column < 5) fireEvent.click(point(13, column));
    }

    expect(screen.getByText('Player 1 wins with five in a row.')).toBeInTheDocument();
    fireEvent.click(point(5, 5));
    expect(point(5, 5)).toHaveAccessibleName('Row 5, column 5: empty');
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ outcome: 'win' }));
  });

  it('reports a win for player 2 as a loss, which the template shows as "Player 2 wins"', () => {
    const onFinish = renderGame();
    fireEvent.click(point(1, 1));
    for (let column = 1; column <= 5; column++) {
      fireEvent.click(point(13, column));
      if (column < 5) fireEvent.click(point(2, column + 2));
    }

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ outcome: 'lose' }));
  });
});
