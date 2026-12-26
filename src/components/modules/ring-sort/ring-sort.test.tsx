// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { GAME_PROPS_STUB } from '@/types/game.stubs';

import type { Peg } from './ring-sort.logic';

import RingSort from './ring-sort';

/** One move from solved: the last blue ring sits on the red peg. */
const ALMOST_SOLVED: Peg[] = [
  ['red', 'red', 'red', 'blue'],
  ['blue', 'blue'],
  ['yellow', 'yellow', 'yellow'],
  [],
];

vi.mock('./ring-sort.logic', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./ring-sort.logic')>()),
  createPuzzle: () => ALMOST_SOLVED.map((peg) => [...peg]),
}));

afterEach(() => vi.useRealTimers());

const renderGame = (onFinish = vi.fn()) => {
  render(
    <I18nProvider>
      <RingSort {...GAME_PROPS_STUB} onFinish={onFinish} />
    </I18nProvider>
  );

  return onFinish;
};

const peg = (number: number) => screen.getByRole('button', { name: new RegExp(`^Peg ${number}:`) });

describe('Ring Sort', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(
      <I18nProvider>
        <RingSort {...GAME_PROPS_STUB} />
      </I18nProvider>
    );

    expect(await axe(container)).toHaveNoViolations();
  });

  it('describes each peg with its top ring first', () => {
    renderGame();

    expect(peg(1)).toHaveAccessibleName('Peg 1: blue, red, red, red, top ring first');
    expect(peg(4)).toHaveAccessibleName('Peg 4: empty');
  });

  it('lifts a ring, moves it and counts the move', () => {
    renderGame();

    fireEvent.click(peg(1));
    expect(peg(1)).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(peg(2));

    expect(peg(2)).toHaveAccessibleName('Peg 2: blue, blue, blue, top ring first');
    expect(peg(1)).toHaveAttribute('aria-pressed', 'false');
  });

  it('puts a lifted ring back when the same peg is tapped again', () => {
    renderGame();

    fireEvent.click(peg(1));
    fireEvent.click(peg(1));

    expect(peg(1)).toHaveAttribute('aria-pressed', 'false');
  });

  it('says so when the target peg is full, and keeps the ring lifted', () => {
    renderGame();

    fireEvent.click(peg(2));
    fireEvent.click(peg(1));

    expect(screen.getByText('That peg is full. Pick another one.')).toBeInTheDocument();
    expect(peg(2)).toHaveAttribute('aria-pressed', 'true');
  });

  it('takes a move back with undo', () => {
    renderGame();
    const undo = screen.getByRole('button', { name: 'Undo' });
    expect(undo).toBeDisabled();

    fireEvent.click(peg(1));
    fireEvent.click(peg(4));
    expect(peg(4)).toHaveAccessibleName('Peg 4: blue, top ring first');
    fireEvent.click(undo);

    expect(peg(1)).toHaveAccessibleName('Peg 1: blue, red, red, red, top ring first');
  });

  it('wins when every colour has its own peg', () => {
    vi.useFakeTimers();
    const onFinish = renderGame();

    fireEvent.click(peg(1));
    fireEvent.click(peg(2));
    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ outcome: 'win' }));
  });
});
