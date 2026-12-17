// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { GAME_PROPS_STUB } from '@/types/game.stubs';

import Battleship from './battleship';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

const renderGame = (onFinish = vi.fn()) => {
  const view = render(
    <I18nProvider>
      <Battleship {...GAME_PROPS_STUB} mode="local" onFinish={onFinish} />
    </I18nProvider>
  );
  return { onFinish, view };
};

const cell = (row: number, column: number) =>
  screen.getByRole('button', { name: new RegExp(`^Row ${row}, column ${column}:`) });

const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

/** Places the whole fleet with the random button, so that the player can confirm. */
function placeRandomly() {
  press('Randomise');
  press('Ready');
}

describe('Battleship', () => {
  it('has no accessibility violations on the hand-over, placing and battle screens', async () => {
    vi.useRealTimers();
    const { view } = renderGame();
    expect(await axe(view.container)).toHaveNoViolations();

    press('I am Player 1');
    expect(await axe(view.container)).toHaveNoViolations();

    placeRandomly();
    press('I am Player 2');
    placeRandomly();
    press('I am Player 1');
    expect(await axe(view.container)).toHaveNoViolations();
  });

  it('starts on a hand-over screen with no board on it', () => {
    renderGame();

    expect(
      screen.getByRole('heading', { name: 'Pass the device to Player 1' })
    ).toBeInTheDocument();
    expect(screen.queryAllByRole('button', { name: /^Row / })).toHaveLength(0);
  });

  it('places ships by choosing a ship and pressing a cell, and takes one back when it is pressed again', () => {
    renderGame();
    press('I am Player 1');

    fireEvent.click(cell(1, 1));
    expect(cell(1, 1)).toHaveAccessibleName('Row 1, column 1: Carrier');
    expect(cell(1, 5)).toHaveAccessibleName('Row 1, column 5: Carrier');
    expect(cell(1, 6)).toHaveAccessibleName('Row 1, column 6: water');

    fireEvent.click(cell(1, 3));
    expect(cell(1, 5)).toHaveAccessibleName('Row 1, column 5: water');
  });

  it('refuses a ship that runs off the board or overlaps another, with a message', () => {
    renderGame();
    press('I am Player 1');

    fireEvent.click(cell(1, 8));
    expect(screen.getByText('That ship does not fit on the board there.')).toBeInTheDocument();

    fireEvent.click(cell(2, 1));
    fireEvent.keyDown(window, { key: 'r' });
    press('Battleship (4)');
    fireEvent.click(cell(1, 3));
    expect(screen.getByText('Ships cannot overlap.')).toBeInTheDocument();
  });

  it('rotates a ship with the R key and the button', () => {
    renderGame();
    press('I am Player 1');

    fireEvent.keyDown(window, { key: 'r' });
    fireEvent.click(cell(1, 1));

    expect(cell(5, 1)).toHaveAccessibleName('Row 5, column 1: Carrier');
    expect(screen.getByRole('button', { name: 'Vertical' })).toBeInTheDocument();
  });

  it('only lets a complete fleet be confirmed', () => {
    renderGame();
    press('I am Player 1');

    expect(screen.getByRole('button', { name: 'Ready' })).toBeDisabled();
    press('Randomise');
    expect(screen.getByRole('button', { name: 'Ready' })).toBeEnabled();
  });

  it('hides each fleet behind a hand-over screen, and shows only shots on the enemy waters', () => {
    renderGame();
    press('I am Player 1');
    fireEvent.click(cell(1, 1));
    press('Randomise');
    press('Ready');

    expect(
      screen.getByRole('heading', { name: 'Pass the device to Player 2' })
    ).toBeInTheDocument();
    expect(screen.queryAllByRole('button', { name: /^Row / })).toHaveLength(0);

    press('I am Player 2');
    expect(screen.getByRole('heading', { name: 'Player 2: place your fleet' })).toBeInTheDocument();
    for (const button of screen.getAllByRole('button', { name: /^Row / })) {
      expect(button.getAttribute('aria-label')).toMatch(/water$/);
    }
  });

  it('plays a turn: fire, see the result, pass the device, and the next player fires', () => {
    renderGame();
    press('I am Player 1');
    placeRandomly();
    press('I am Player 2');
    placeRandomly();
    press('I am Player 1');

    expect(screen.getByText('Player 1: choose a cell to fire at.')).toBeInTheDocument();
    fireEvent.click(cell(1, 1));
    expect(screen.getByText(/^Player 1 fired at row 1, column 1: (miss|hit)/)).toBeInTheDocument();

    fireEvent.click(cell(2, 2));
    expect(cell(2, 2)).toHaveAccessibleName('Row 2, column 2: not fired at');

    press('End turn and pass the device');
    expect(
      screen.getByRole('heading', { name: 'Pass the device to Player 2' })
    ).toBeInTheDocument();
    expect(screen.queryAllByRole('button', { name: /^Row / })).toHaveLength(0);
    press('I am Player 2');
    expect(screen.getByText('Player 2: choose a cell to fire at.')).toBeInTheDocument();
    expect(cell(1, 1)).toHaveAccessibleName('Row 1, column 1: not fired at');
  });

  it('plays a whole game to the end and reports the winner once', () => {
    const { onFinish } = renderGame();
    press('I am Player 1');
    placeRandomly();
    press('I am Player 2');
    placeRandomly();
    press('I am Player 1');

    // Both players sweep the sea cell by cell, taking turns, until one of the fleets is gone.
    for (let turnNumber = 0; turnNumber < 200; turnNumber++) {
      const index = Math.floor(turnNumber / 2);
      const row = Math.floor(index / 10) + 1;
      const column = (index % 10) + 1;
      fireEvent.click(cell(row, column));
      if (screen.queryByRole('button', { name: 'End turn and pass the device' })) {
        press('End turn and pass the device');
        press(
          screen.queryByRole('button', { name: 'I am Player 2' })
            ? 'I am Player 2'
            : 'I am Player 1'
        );
      } else {
        break;
      }
    }

    expect(screen.getByText(/wins\.$/)).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(onFinish).toHaveBeenCalledTimes(1);
  });
});
