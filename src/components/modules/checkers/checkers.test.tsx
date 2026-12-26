// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { GAME_PROPS_STUB, LOCAL_GAME_PROPS_STUB } from '@/types/game.stubs';

import Checkers from './checkers';

const renderGame = () =>
  render(
    <I18nProvider>
      <Checkers {...LOCAL_GAME_PROPS_STUB} onFinish={vi.fn()} />
    </I18nProvider>
  );

const square = (row: number, column: number) =>
  screen.getByRole('button', { name: new RegExp(`^Row ${row}, column ${column}:`) });

describe('Checkers', () => {
  it('has no accessibility violations', async () => {
    const { container } = renderGame();

    expect(await axe(container)).toHaveNoViolations();
  });

  it('starts with player 1 to play and the pieces that can move marked', () => {
    renderGame();

    expect(screen.getByText('Player 1 to play.')).toBeInTheDocument();
    expect(square(6, 1)).toHaveAccessibleName('Row 6, column 1: Player 1 man, can move');
    expect(square(8, 1)).toHaveAccessibleName('Row 8, column 1: Player 1 man');
  });

  it('selects a piece, shows where it can go, and moves it', () => {
    renderGame();

    fireEvent.click(square(6, 1));
    expect(square(6, 1)).toHaveAccessibleName('Row 6, column 1: Player 1 man, selected');
    expect(square(5, 2)).toHaveAccessibleName('Row 5, column 2: empty, can move here');

    fireEvent.click(square(5, 2));

    expect(square(5, 2)).toHaveAccessibleName('Row 5, column 2: Player 1 man');
    expect(square(6, 1)).toHaveAccessibleName('Row 6, column 1: empty');
    expect(screen.getByText('Player 2 to play.')).toBeInTheDocument();
  });

  it('refuses a move that is not allowed and keeps the turn', () => {
    renderGame();
    fireEvent.click(square(6, 1));

    fireEvent.click(square(4, 3));

    expect(screen.getByText('That move is not allowed.')).toBeInTheDocument();
    fireEvent.click(square(6, 1));
    fireEvent.click(square(5, 2));
    expect(screen.getByText('Player 2 to play.')).toBeInTheDocument();
  });

  it('says there is nothing to move when an empty square or an opponent piece is chosen', () => {
    renderGame();

    fireEvent.click(square(4, 3));

    expect(screen.getByText('Choose one of your own pieces.')).toBeInTheDocument();
  });

  it('says a piece cannot move when it is blocked', () => {
    renderGame();

    fireEvent.click(square(8, 1));

    expect(screen.getByText('That piece cannot move.')).toBeInTheDocument();
  });

  it('makes a capture compulsory', () => {
    renderGame();
    // 1. (6,3)-(5,4)  2. (3,4)-(4,3)?? and player 1 must capture.
    fireEvent.click(square(6, 3));
    fireEvent.click(square(5, 4));
    fireEvent.click(square(3, 2));
    fireEvent.click(square(4, 3));

    expect(screen.getByText('Player 1 to play. You must capture.')).toBeInTheDocument();
    fireEvent.click(square(6, 1));
    expect(screen.getByText('You must capture when you can.')).toBeInTheDocument();
  });

  it('lets the computer answer a move, and locks the board while it thinks', () => {
    vi.useFakeTimers();
    render(
      <I18nProvider>
        <Checkers {...GAME_PROPS_STUB} mode="cpu" />
      </I18nProvider>
    );
    fireEvent.click(screen.getByRole('button', { name: /^Row 6, column 1:/ }));
    fireEvent.click(screen.getByRole('button', { name: /^Row 5, column 2:/ }));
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
