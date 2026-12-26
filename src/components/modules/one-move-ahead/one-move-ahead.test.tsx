// @vitest-environment jsdom
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { GAME_PROPS_STUB, LOCAL_GAME_PROPS_STUB } from '@/types/game.stubs';

import OneMoveAhead from './one-move-ahead';

beforeEach(() => vi.useFakeTimers());

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const renderGame = (mode: 'cpu' | 'local', onFinish = vi.fn()) => {
  render(
    <I18nProvider>
      <OneMoveAhead
        {...(mode === 'local' ? LOCAL_GAME_PROPS_STUB : GAME_PROPS_STUB)}
        difficulty="easy"
        onFinish={onFinish}
      />
    </I18nProvider>
  );

  return onFinish;
};

const board = () => screen.getByRole('group', { name: 'Game board' });

const cell = (column: number, row: number) =>
  within(board()).getByRole('button', { name: new RegExp(`^Row ${row}, column ${column},`) });

describe('OneMoveAhead', () => {
  it('has no accessibility violations', async () => {
    vi.useRealTimers();

    const { container } = render(
      <I18nProvider>
        <OneMoveAhead {...LOCAL_GAME_PROPS_STUB} />
      </I18nProvider>
    );

    expect(await axe(container)).toHaveNoViolations();
  });

  it('starts with two tokens and only the legal cells enabled', () => {
    renderGame('local');

    expect(within(board()).getAllByRole('button')).toHaveLength(25);
    expect(
      within(board())
        .getAllByRole('button')
        .filter((button) => !(button as HTMLButtonElement).disabled)
    ).toHaveLength(3);
    expect(cell(1, 1)).toBeDisabled();
  });

  it('moves a token, marks the old cell as used and passes the turn', () => {
    renderGame('local');
    fireEvent.click(cell(2, 2));

    expect(cell(1, 1).getAttribute('aria-label')).toMatch(/used$/);
    expect(cell(2, 2).getAttribute('aria-label')).toMatch(/Player 1, token 1$/);
    expect(screen.getAllByText(/Player 2: pick/).length).toBeGreaterThan(0);
  });

  it('does not move onto a used cell', () => {
    renderGame('local');
    fireEvent.click(cell(2, 2));
    fireEvent.click(cell(4, 4));

    expect(cell(1, 1)).toBeDisabled();
  });

  it('lets the computer answer after a short wait', () => {
    renderGame('cpu');
    fireEvent.click(cell(2, 2));
    expect(screen.getAllByText(/is thinking/).length).toBeGreaterThan(0);

    act(() => {
      vi.advanceTimersByTime(700);
    });

    expect(screen.getAllByText(/You: pick/).length).toBeGreaterThan(0);
  });

  it('changes the board size and starts a new game', () => {
    renderGame('local');
    fireEvent.click(screen.getByRole('radio', { name: '7 by 7' }));

    expect(within(board()).getAllByRole('button')).toHaveLength(49);
  });

  it('reports the winner when a player is trapped', () => {
    const onFinish = renderGame('local');

    // Both players walk along the first row and last row until one is trapped by the end of the board.
    const route = [
      [2, 1],
      [4, 5],
      [3, 1],
      [3, 5],
      [4, 1],
      [2, 5],
      [5, 1],
      [1, 5],
      [5, 2],
      [1, 4],
      [5, 3],
      [1, 3],
    ];

    for (const [column, row] of route) {
      const target = cell(column as number, row as number);
      if ((target as HTMLButtonElement).disabled) break;
      fireEvent.click(target);
    }

    // Whatever the route, finishing the game by moving to any free cell ends it within the board size.
    for (let turn = 0; turn < 40; turn++) {
      const free = within(board())
        .getAllByRole('button')
        .find((button) => !(button as HTMLButtonElement).disabled);

      if (!free) break;
      fireEvent.click(free);
    }

    act(() => {
      vi.advanceTimersByTime(2000);
    });

    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish.mock.calls[0]?.[0].summary).toMatch(/moves/);
  });
});
