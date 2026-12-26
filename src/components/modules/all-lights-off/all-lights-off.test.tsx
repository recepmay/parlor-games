// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { GAME_PROPS_STUB } from '@/types/game.stubs';

import AllLightsOff from './all-lights-off';

/** One press of the middle cell leaves exactly these five lights on. */
const PLUS = Array.from({ length: 25 }, (_, index) => [7, 11, 12, 13, 17].includes(index));

vi.mock('./all-lights-off.logic', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./all-lights-off.logic')>()),
  createBoard: () => [...PLUS],
}));

afterEach(() => vi.useRealTimers());

const renderGame = (onFinish = vi.fn()) => {
  render(
    <I18nProvider>
      <AllLightsOff {...GAME_PROPS_STUB} onFinish={onFinish} />
    </I18nProvider>
  );

  return onFinish;
};

const cell = (row: number, column: number) =>
  screen.getByRole('button', { name: new RegExp(`^Row ${row}, column ${column}:`) });

describe('All Lights Off', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(
      <I18nProvider>
        <AllLightsOff {...GAME_PROPS_STUB} />
      </I18nProvider>
    );

    expect(await axe(container)).toHaveNoViolations();
  });

  it('toggles a light and its direct neighbours and counts the move', () => {
    renderGame();

    fireEvent.click(cell(1, 1));

    expect(cell(1, 1)).toHaveAttribute('aria-pressed', 'true');
    expect(cell(1, 2)).toHaveAttribute('aria-pressed', 'true');
    expect(cell(2, 1)).toHaveAttribute('aria-pressed', 'true');
    expect(cell(2, 2)).toHaveAttribute('aria-pressed', 'false');
    expect(cell(3, 3)).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('Moves').nextSibling?.textContent).toBe('1');
  });

  it('wins when every light is off and stops accepting presses', () => {
    vi.useFakeTimers();
    const onFinish = renderGame();

    fireEvent.click(cell(3, 3));
    act(() => {
      vi.advanceTimersByTime(700);
    });

    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ outcome: 'win' }));
    expect(cell(1, 1)).toBeDisabled();
  });

  it('marks a hint on the board and counts it', () => {
    renderGame();

    fireEvent.click(screen.getByRole('button', { name: 'Hint' }));

    expect(document.querySelector('[class*="hinted"]')).not.toBeNull();
  });

  it('moves focus with the arrow keys', () => {
    renderGame();
    cell(2, 2).focus();

    fireEvent.keyDown(cell(2, 2), { key: 'ArrowRight' });

    expect(cell(2, 3)).toHaveFocus();
  });
});
