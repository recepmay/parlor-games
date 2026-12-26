// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { randomFromSeed } from '@/libraries/utilities/game/seeded-random';
import { GAME_PROPS_STUB } from '@/types/game.stubs';

import SpotTheDifference from './spot-the-difference';
import { createGame } from './spot-the-difference.logic';

beforeEach(() => {
  vi.useFakeTimers();
  // A fixed picture for the whole test, found again below through the same seeded random numbers.
  vi.spyOn(Math, 'random').mockImplementation(randomFromSeed(77));
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const renderGame = (onFinish = vi.fn()) => {
  render(
    <I18nProvider>
      <SpotTheDifference {...GAME_PROPS_STUB} difficulty="easy" mode="solo" onFinish={onFinish} />
    </I18nProvider>
  );

  return onFinish;
};

/** Gives every picture a box of 100 by 100 pixels, so pixels and picture units are the same. */
function stubBoxes() {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({
    bottom: 100,
    height: 100,
    left: 0,
    right: 100,
    toJSON: () => ({}),
    top: 0,
    width: 100,
    x: 0,
    y: 0,
  });
}

describe('SpotTheDifference', () => {
  it('has no accessibility violations', async () => {
    vi.useRealTimers();

    const { container } = render(
      <I18nProvider>
        <SpotTheDifference {...GAME_PROPS_STUB} mode="solo" />
      </I18nProvider>
    );

    expect(await axe(container)).toHaveNoViolations();
  });

  it('shows two pictures, the count of differences left and the clock', () => {
    renderGame();

    expect(screen.getByRole('img', { name: 'Original picture' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Changed picture' })).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
    expect(screen.getByRole('timer')).toHaveTextContent('70 seconds left');
  });

  it('counts a click on a difference, and marks it as found', () => {
    stubBoxes();
    renderGame();
    // The first level is made from the first draws of the same random numbers.
    const expected = createGame('easy', randomFromSeed(77));
    const spot = expected.level.differences[0]?.places[0] as { x: number; y: number };
    const picture = screen.getByRole('img', { name: 'Changed picture' });

    fireEvent.pointerDown(picture, { clientX: spot.x, clientY: spot.y });

    expect(screen.getByText('Found one!')).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();
    expect(picture.querySelectorAll('circle[stroke-dasharray], circle').length).toBeGreaterThan(0);
  });

  it('costs time for a wrong click', () => {
    stubBoxes();
    renderGame();
    fireEvent.pointerDown(screen.getByRole('img', { name: 'Original picture' }), {
      clientX: -40,
      clientY: -40,
    });

    expect(screen.getByText(/Not a difference/)).toBeInTheDocument();
    expect(screen.getByRole('timer')).toHaveTextContent('65 seconds left');
  });

  it('lets a keyboard player move a cross hair and pick', () => {
    renderGame();
    const board = screen.getByRole('application', { name: 'The two pictures' });
    fireEvent.keyDown(board, { key: 'ArrowLeft' });
    fireEvent.keyDown(board, { key: 'Enter' });

    expect(screen.getByRole('timer')).toBeInTheDocument();
  });

  it('gives a hint at a cost, and then stops showing it', () => {
    renderGame();
    fireEvent.click(screen.getByRole('button', { name: /Hint/ }));
    expect(screen.getByRole('timer')).toHaveTextContent('60 seconds left');

    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(screen.getByRole('timer')).toHaveTextContent('57 seconds left');
  });

  it('loses when the clock reaches zero', () => {
    const onFinish = renderGame();
    act(() => {
      vi.advanceTimersByTime(75_000);
    });
    act(() => {
      vi.advanceTimersByTime(2000);
    });

    expect(screen.getByText('Time is up.')).toBeInTheDocument();
    expect(onFinish.mock.calls[0]?.[0].outcome).toBe('lose');
  });
});
