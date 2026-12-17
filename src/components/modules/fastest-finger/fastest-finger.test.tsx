// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { GAME_PROPS_STUB } from '@/types/game.stubs';

import FastestFinger from './fastest-finger';
import { MINIMUM_WAIT_MILLISECONDS, ROUNDS_TO_WIN } from './fastest-finger.logic';

beforeEach(() => {
  vi.useFakeTimers();
  window.localStorage.clear();
  // The shortest possible wait, so that the tests know exactly when the signal appears.
  vi.spyOn(Math, 'random').mockReturnValue(0);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const renderGame = (onFinish = vi.fn()) => {
  render(
    <I18nProvider>
      <FastestFinger {...GAME_PROPS_STUB} mode="local" onFinish={onFinish} />
    </I18nProvider>
  );
  return onFinish;
};

const advance = (milliseconds: number) =>
  act(() => {
    vi.advanceTimersByTime(milliseconds);
  });
const playerButton = (number: number) =>
  screen.getByRole('button', { name: new RegExp(`^Player ${number}, key`) });
const pressPlayer = (number: number) => fireEvent.pointerDown(playerButton(number), { button: 0 });
const startMatch = (name = /Start match/) => fireEvent.click(screen.getByRole('button', { name }));

describe('FastestFinger', () => {
  it('has no accessibility violations on the setup screen and during a round', async () => {
    vi.useRealTimers();
    const { container } = render(
      <I18nProvider>
        <FastestFinger {...GAME_PROPS_STUB} mode="local" />
      </I18nProvider>
    );
    expect(await axe(container)).toHaveNoViolations();

    startMatch();
    expect(await axe(container)).toHaveNoViolations();
  });

  it('lets the players choose two to four players and remembers the choice', () => {
    renderGame();
    fireEvent.click(screen.getByRole('radio', { name: '4 players' }));
    startMatch();

    expect(screen.getAllByRole('button', { name: /^Player \d, key/ })).toHaveLength(4);
    expect(window.localStorage.getItem('parlor:fastest-finger:players')).toBe('4');
  });

  it('starts at two players', () => {
    renderGame();
    startMatch();

    expect(screen.getAllByRole('button', { name: /^Player \d, key/ })).toHaveLength(2);
  });

  it('shows the signal after the random countdown, and gives the round to the first press', () => {
    renderGame();
    startMatch();
    expect(screen.getByText('Wait…')).toBeTruthy();

    advance(MINIMUM_WAIT_MILLISECONDS);
    expect(screen.getByText('Go!')).toBeTruthy();

    pressPlayer(2);
    expect(screen.getByText('Player 2 wins the round!')).toBeTruthy();
    expect(screen.getByRole('list', { name: 'Round wins' }).textContent).toContain('1 of 3');
  });

  it('does not count a second press after the round is won', () => {
    renderGame();
    startMatch();
    advance(MINIMUM_WAIT_MILLISECONDS);
    pressPlayer(1);

    expect((playerButton(2) as HTMLButtonElement).disabled).toBe(true);
  });

  it('locks a player out for pressing early and lets the others win', () => {
    renderGame();
    startMatch();
    pressPlayer(1);

    expect((playerButton(1) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getAllByText(/Too early: Player 1/).length).toBeGreaterThan(0);

    advance(MINIMUM_WAIT_MILLISECONDS);
    pressPlayer(2);
    expect(screen.getByText('Player 2 wins the round!')).toBeTruthy();
  });

  it('plays the round again when everyone presses early', () => {
    renderGame();
    startMatch();
    pressPlayer(1);
    pressPlayer(2);

    expect(screen.getByText('Everyone jumped the gun.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Play the round again' }));
    expect(screen.getByText('Wait…')).toBeTruthy();
  });

  it('works with the keyboard keys of the players', () => {
    renderGame();
    startMatch();
    advance(MINIMUM_WAIT_MILLISECONDS);
    fireEvent.keyDown(window, { key: 'l' });

    expect(screen.getByText('Player 2 wins the round!')).toBeTruthy();
  });

  it('counts the click that follows a pointer press only once', () => {
    renderGame();
    startMatch();
    advance(MINIMUM_WAIT_MILLISECONDS);
    pressPlayer(1);
    fireEvent.click(playerButton(1));

    expect(screen.getByRole('list', { name: 'Round wins' }).textContent).toContain('1 of 3');
  });

  it('declares the match winner after enough round wins and reports it once', () => {
    const onFinish = renderGame();
    startMatch();
    for (let round = 0; round < ROUNDS_TO_WIN; round++) {
      if (round > 0) fireEvent.click(screen.getByRole('button', { name: 'Next round' }));
      advance(MINIMUM_WAIT_MILLISECONDS);
      pressPlayer(1);
    }
    advance(1500);

    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish.mock.calls[0]?.[0]).toMatchObject({
      headline: 'Player 1 wins!',
      outcome: 'win',
    });
  });

  it('stops the countdown when the game is closed', () => {
    const clearSpy = vi.spyOn(window, 'clearTimeout');
    const { unmount } = render(
      <I18nProvider>
        <FastestFinger {...GAME_PROPS_STUB} mode="local" />
      </I18nProvider>
    );
    startMatch();
    unmount();

    expect(clearSpy).toHaveBeenCalled();
  });
});
