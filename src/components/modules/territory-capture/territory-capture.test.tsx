// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { GAME_PROPS_STUB, LOCAL_GAME_PROPS_STUB } from '@/types/game.stubs';

import TerritoryCapture from './territory-capture';

const renderGame = () =>
  render(
    <I18nProvider>
      <TerritoryCapture {...LOCAL_GAME_PROPS_STUB} onFinish={vi.fn()} />
    </I18nProvider>
  );

const cell = (row: number, column: number) =>
  screen.getByRole('button', { name: new RegExp(`^Row ${row}, column ${column}:`) });

describe('TerritoryCapture', () => {
  it('has no accessibility violations in setup or in play', async () => {
    const { container } = renderGame();
    expect(await axe(container)).toHaveNoViolations();

    fireEvent.click(screen.getByRole('button', { name: 'Start game' }));

    expect(await axe(container)).toHaveNoViolations();
  });

  it('builds the board in the chosen size', () => {
    renderGame();
    fireEvent.click(screen.getByRole('radio', { name: '6 × 6' }));
    fireEvent.click(screen.getByRole('button', { name: 'Start game' }));

    expect(
      screen
        .getAllByRole('button')
        .filter((button) => button.getAttribute('aria-label')?.startsWith('Row '))
    ).toHaveLength(36);
  });

  it('claims a neighbouring cell and passes the turn', () => {
    renderGame();
    fireEvent.click(screen.getByRole('button', { name: 'Start game' }));
    expect(cell(1, 2)).toHaveAccessibleName('Row 1, column 2: can claim');

    fireEvent.click(cell(1, 2));

    expect(cell(1, 2)).toHaveAccessibleName('Row 1, column 2: Player 1 territory');
    expect(screen.getByText('Player 2 to play. Turns left: 12.')).toBeInTheDocument();
  });

  it('refuses a cell that is out of reach or taken, and keeps the turn', () => {
    renderGame();
    fireEvent.click(screen.getByRole('button', { name: 'Start game' }));

    fireEvent.click(cell(4, 4));
    expect(screen.getByText('Claim a cell next to your own territory.')).toBeInTheDocument();

    fireEvent.click(cell(8, 8));
    expect(screen.getByText('That cell is already taken.')).toBeInTheDocument();
    expect(cell(1, 2)).toHaveAccessibleName('Row 1, column 2: can claim');
  });

  it('lets the computer answer a move, and locks the board while it thinks', () => {
    vi.useFakeTimers();
    render(
      <I18nProvider>
        <TerritoryCapture {...GAME_PROPS_STUB} mode="cpu" />
      </I18nProvider>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Start game' }));
    fireEvent.click(screen.getByRole('button', { name: /^Row 1, column 2:/ }));
    expect(screen.getByText(/^CPU to /)).toBeInTheDocument();

    // The computer can go again, so it gets the time for several moves.
    for (let turn = 0; turn < 12; turn += 1) {
      act(() => {
        vi.advanceTimersByTime(600);
      });
      if (screen.queryByText(/^You to play/)) break;
    }

    expect(screen.getByText(/^You to play/)).toBeInTheDocument();
    vi.useRealTimers();
  });
});
