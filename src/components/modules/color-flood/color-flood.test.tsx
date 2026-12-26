// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { GAME_PROPS_STUB } from '@/types/game.stubs';

import ColorFlood from './color-flood';

/** Easy is 8 by 8: a blue column, a green column, then yellow. Green then yellow floods it. */
const STRIPES = Array.from({ length: 64 }, (_, cell) => (cell % 8 < 2 ? cell % 8 : 2));
const MOVE_LIMIT = 3;

vi.mock('./color-flood.logic', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./color-flood.logic')>()),
  createLevel: () => ({ grid: [...STRIPES], moveLimit: MOVE_LIMIT }),
}));

afterEach(() => vi.useRealTimers());

const renderGame = (onFinish = vi.fn()) => {
  render(
    <I18nProvider>
      <ColorFlood {...GAME_PROPS_STUB} onFinish={onFinish} />
    </I18nProvider>
  );

  return onFinish;
};

const swatch = (name: RegExp) => screen.getByRole('button', { name });

describe('Color Flood', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(
      <I18nProvider>
        <ColorFlood {...GAME_PROPS_STUB} />
      </I18nProvider>
    );

    expect(await axe(container)).toHaveNoViolations();
  });

  it('disables the colour the corner already has', () => {
    renderGame();

    expect(swatch(/^Blue/)).toBeDisabled();
    expect(swatch(/^Green/)).toBeEnabled();
  });

  it('spreads the flood and counts a move when a colour is picked', () => {
    renderGame();

    fireEvent.click(swatch(/^Green/));

    expect(screen.getByText('Moves left').nextSibling?.textContent).toBe('2');
    expect(swatch(/^Green/)).toBeDisabled();
  });

  it('picks colours with the number keys and ignores colours the level lacks', () => {
    renderGame();

    fireEvent.keyDown(window, { key: '2' });
    fireEvent.keyDown(window, { key: '9' });
    fireEvent.keyDown(window, { key: 'a' });

    expect(screen.getByText('Moves left').nextSibling?.textContent).toBe('2');
  });

  it('wins when the board is one colour within the limit', () => {
    vi.useFakeTimers();
    const onFinish = renderGame();

    fireEvent.click(swatch(/^Green/));
    fireEvent.click(swatch(/^Yellow/));
    act(() => {
      vi.advanceTimersByTime(700);
    });

    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ outcome: 'win' }));
  });

  it('loses when the moves run out first', () => {
    vi.useFakeTimers();
    const onFinish = renderGame();

    fireEvent.click(swatch(/^Green/));
    fireEvent.click(swatch(/^Blue/));
    fireEvent.click(swatch(/^Green/));
    act(() => {
      vi.advanceTimersByTime(700);
    });

    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ outcome: 'lose' }));
    expect(swatch(/^Blue/)).toBeDisabled();
  });
});
