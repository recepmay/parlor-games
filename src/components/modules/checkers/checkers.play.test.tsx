// @vitest-environment jsdom
import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { playOn, sitAt } from '@/libraries/utilities/testing/game-table';
import { LOCAL_GAME_PROPS_STUB } from '@/types/game.stubs';

import Checkers from './checkers';

afterEach(() => vi.restoreAllMocks());

const options = (detail: string) =>
  screen
    .queryAllByRole('button')
    .filter(
      (cell) => cell.getAttribute('aria-label')?.endsWith(detail) && !cell.hasAttribute('disabled')
    );

const moveSomething = () => {
  const [target] = options('can move here');
  const pieces = options(', can move');
  const piece = pieces[Math.floor(Math.random() * pieces.length)];
  if (target) fireEvent.click(target);
  else if (piece) fireEvent.click(piece);
};

describe('a match of Checkers', () => {
  it.each(['easy', 'medium'] as const)(
    'is played to the end against the CPU on %s',
    (difficulty) => {
      const onFinish = sitAt(Checkers, { difficulty });
      expect(playOn(onFinish, moveSomething, { pace: 700, turns: 700 }).outcome).toMatch(
        /win|lose|draw/
      );
    }
  );

  it('explains why a square cannot be used', () => {
    sitAt(Checkers, LOCAL_GAME_PROPS_STUB);
    const empty = screen.getAllByRole('button', { name: /: empty$/ });
    for (const cell of empty.slice(0, 2)) fireEvent.click(cell);
    const [piece] = options(', can move');

    if (piece) {
      fireEvent.click(piece);
      fireEvent.click(piece);
    }

    expect(screen.getByText(/to play/)).toBeInTheDocument();
  });
});
