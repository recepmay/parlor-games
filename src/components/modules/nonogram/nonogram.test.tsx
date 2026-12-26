// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { GAME_PROPS_STUB } from '@/types/game.stubs';

import Nonogram from './nonogram';

/** A plus sign: row 3 and column 3 are filled. */
const PLUS = Array.from(
  { length: 25 },
  (_, index) => Math.floor(index / 5) === 2 || index % 5 === 2
);

vi.mock('./nonogram.logic', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./nonogram.logic')>()),
  createPicture: () => PLUS,
}));

afterEach(() => vi.useRealTimers());

const renderGame = (onFinish = vi.fn()) => {
  render(
    <I18nProvider>
      <Nonogram {...GAME_PROPS_STUB} onFinish={onFinish} />
    </I18nProvider>
  );

  return onFinish;
};

const cell = (row: number, column: number) =>
  screen.getByRole('button', { name: new RegExp(`^Row ${row}, column ${column}:`) });

const fillPlus = () => {
  PLUS.forEach((isFilled, index) => {
    if (isFilled) fireEvent.click(cell(Math.floor(index / 5) + 1, (index % 5) + 1));
  });
};

describe('Nonogram', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(
      <I18nProvider>
        <Nonogram {...GAME_PROPS_STUB} />
      </I18nProvider>
    );

    expect(await axe(container)).toHaveNoViolations();
  });

  it('shows the row and column clues', () => {
    renderGame();

    expect(screen.getByRole('img', { name: 'Row 3 clue: 5' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Column 1 clue: 1' })).toBeInTheDocument();
  });

  it('fills and clears a cell with the fill tool', () => {
    renderGame();

    fireEvent.click(cell(1, 1));
    expect(cell(1, 1)).toHaveAccessibleName(/filled/i);
    fireEvent.click(cell(1, 1));
    expect(cell(1, 1)).toHaveAccessibleName(/empty/);
  });

  it('marks cells as empty with the mark tool, the X key and a right click', () => {
    renderGame();

    fireEvent.click(screen.getByRole('button', { name: 'Mark empty' }));
    fireEvent.click(cell(1, 1));
    fireEvent.keyDown(cell(1, 2), { key: 'x' });
    fireEvent.contextMenu(cell(1, 3));

    expect(cell(1, 1)).toHaveAccessibleName(/marked/);
    expect(cell(1, 2)).toHaveAccessibleName(/marked/);
    expect(cell(1, 3)).toHaveAccessibleName(/marked/);
  });

  it('wins when the filled cells match every clue', () => {
    vi.useFakeTimers();
    const onFinish = renderGame();

    fillPlus();
    act(() => {
      vi.advanceTimersByTime(700);
    });

    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ outcome: 'win' }));
    expect(cell(1, 1)).toBeDisabled();
  });

  it('does not win on a wrong pattern, and reset clears the board', () => {
    const onFinish = renderGame();

    fireEvent.click(cell(1, 1));
    fireEvent.click(screen.getByRole('button', { name: 'Reset board' }));

    expect(cell(1, 1)).toHaveAccessibleName(/empty/);
    expect(onFinish).not.toHaveBeenCalled();
  });

  it('moves focus with the arrow keys', () => {
    renderGame();
    cell(2, 2).focus();

    fireEvent.keyDown(cell(2, 2), { key: 'ArrowDown' });

    expect(cell(3, 2)).toHaveFocus();
  });
});
