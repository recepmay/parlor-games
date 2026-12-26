// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { GAME_PROPS_STUB } from '@/types/game.stubs';

import Sudoku from './sudoku';

/** A valid board with its first two cells blanked, so the answers are known. */
const SOLUTION = Array.from(
  { length: 81 },
  (_, index) => ((Math.floor(index / 9) * 3 + Math.floor(index / 27) + (index % 9)) % 9) + 1
);

const PUZZLE = SOLUTION.map((digit, index) => (index < 2 ? 0 : digit));

vi.mock('./sudoku.logic', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./sudoku.logic')>()),
  createPuzzle: () => ({ puzzle: PUZZLE, solution: SOLUTION }),
}));

const renderGame = (onFinish = vi.fn()) => {
  render(
    <I18nProvider>
      <Sudoku {...GAME_PROPS_STUB} onFinish={onFinish} />
    </I18nProvider>
  );

  return onFinish;
};

const pad = (digit: number) =>
  fireEvent.click(screen.getByRole('button', { name: new RegExp(`^${digit}$`) }));

describe('Sudoku', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(
      <I18nProvider>
        <Sudoku {...GAME_PROPS_STUB} />
      </I18nProvider>
    );

    expect(await axe(container)).toHaveNoViolations();
  });

  it('counts a wrong number as a mistake and lets it be erased', () => {
    renderGame();

    pad(((SOLUTION[0] as number) % 9) + 1);

    expect(screen.getByText('1 / 3')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Erase' }));
    expect(screen.getByRole('button', { name: /Row 1, column 1: empty/ })).toBeInTheDocument();
  });

  it('ends the game after three mistakes', () => {
    const onFinish = renderGame();
    const wrong = ((SOLUTION[0] as number) % 9) + 1;

    pad(wrong);
    fireEvent.click(screen.getByRole('button', { name: 'Erase' }));
    pad(wrong);
    fireEvent.click(screen.getByRole('button', { name: 'Erase' }));
    pad(wrong);

    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ outcome: 'lose' }));
  });

  it('wins when the last correct numbers are entered', () => {
    const onFinish = renderGame();

    pad(SOLUTION[0] as number);
    fireEvent.click(screen.getByRole('button', { name: /Row 1, column 2/ }));
    pad(SOLUTION[1] as number);

    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ outcome: 'win' }));
  });

  it('writes pencil marks instead of numbers in notes mode', () => {
    const onFinish = renderGame();

    fireEvent.click(screen.getByRole('button', { name: 'Notes off' }));
    pad(1);
    pad(2);

    expect(
      screen.getByRole('button', { name: /Row 1, column 1: empty, notes 1, 2/ })
    ).toBeInTheDocument();
    expect(screen.getByText('0 / 3')).toBeInTheDocument();
    expect(onFinish).not.toHaveBeenCalled();
  });

  it('fills the selected cell with the right number when a hint is used', () => {
    renderGame();

    fireEvent.click(screen.getByRole('button', { name: 'Hint' }));

    expect(
      screen.getByRole('button', { name: new RegExp(`Row 1, column 1: ${SOLUTION[0]}`) })
    ).toBeInTheDocument();
  });

  it('moves the selection with the arrow keys and accepts typed digits', () => {
    const onFinish = renderGame();

    fireEvent.keyDown(window, { key: String(SOLUTION[0]) });
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    fireEvent.keyDown(window, { key: String(SOLUTION[1]) });

    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ outcome: 'win' }));
  });
});
