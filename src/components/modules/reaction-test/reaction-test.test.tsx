// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { GAME_PROPS_STUB } from '@/types/game.stubs';

import ReactionTest from './reaction-test';
import {
  MAXIMUM_WAIT_MILLISECONDS,
  MINIMUM_WAIT_MILLISECONDS,
  SOLO_ROUNDS,
} from './reaction-test.logic';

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

const renderGame = (mode: 'local' | 'solo' = 'solo', onFinish = vi.fn()) => {
  render(
    <I18nProvider>
      <ReactionTest {...GAME_PROPS_STUB} difficulty="easy" mode={mode} onFinish={onFinish} />
    </I18nProvider>
  );

  return onFinish;
};

const pad = () => document.querySelector('button[class*="pad"]') as HTMLButtonElement;
const press = () => fireEvent.pointerDown(pad(), { button: 0 });

const advance = (milliseconds: number) =>
  act(() => {
    vi.advanceTimersByTime(milliseconds);
  });

/** Starts a round, waits for the signal and reacts after the given time. */
function playRound(reactionMilliseconds: number) {
  const next = screen.queryByRole('button', { name: 'Next round' });
  if (next) fireEvent.click(next);
  else press();
  advance(MINIMUM_WAIT_MILLISECONDS);
  advance(reactionMilliseconds);
  press();
}

describe('ReactionTest', () => {
  it('has no accessibility violations', async () => {
    vi.useRealTimers();

    const { container } = render(
      <I18nProvider>
        <ReactionTest {...GAME_PROPS_STUB} mode="solo" />
      </I18nProvider>
    );

    expect(await axe(container)).toHaveNoViolations();
  });

  it('starts on a waiting screen that asks the player to press', () => {
    renderGame();

    expect(pad().textContent).toContain('Start');
    expect(screen.getByText('Round 1 of 5')).toBeTruthy();
  });

  it('turns to the waiting state, then shows the signal only after the random wait', () => {
    renderGame();
    press();
    expect(pad().textContent).toContain('Wait for green');

    advance(1000);
    expect(pad().textContent).toContain('Wait for green');

    advance(MAXIMUM_WAIT_MILLISECONDS);
    expect(pad().textContent).toContain('Press now!');
  });

  it('measures the time from the signal and shows it in milliseconds', () => {
    renderGame();
    vi.spyOn(performance, 'now').mockReturnValue(5000);
    press();
    advance(MAXIMUM_WAIT_MILLISECONDS);
    vi.spyOn(performance, 'now').mockReturnValue(5312);
    press();

    expect(pad().textContent).toContain('312 ms');
  });

  it('penalises pressing before the signal and does not start the signal for that round', () => {
    renderGame();
    press();
    press();

    expect(pad().textContent).toContain('Too soon!');
    advance(MAXIMUM_WAIT_MILLISECONDS * 2);
    expect(pad().textContent).toContain('Too soon!');
    expect(screen.getAllByText('Too soon! +1000 ms').length).toBeGreaterThan(0);
  });

  it('works from the keyboard without counting the follow-up click twice', () => {
    renderGame();
    fireEvent.keyDown(pad(), { key: ' ' });
    fireEvent.click(pad());

    expect(pad().textContent).toContain('Wait for green');
    advance(MAXIMUM_WAIT_MILLISECONDS);
    fireEvent.keyDown(pad(), { key: 'Enter' });

    expect(screen.getByRole('list', { name: 'Your rounds' }).querySelectorAll('li')).toHaveLength(
      1
    );
  });

  it('plays all rounds, tracks best and average, and reports a win for a quick average', () => {
    const onFinish = renderGame();
    for (let round = 0; round < SOLO_ROUNDS; round++) playRound(0);
    advance(1000);

    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish.mock.calls[0]?.[0]).toMatchObject({ outcome: 'win' });
    expect(pad().disabled).toBe(true);
  });

  it('reports a loss when false starts push the average over the target', () => {
    const onFinish = renderGame();

    for (let round = 0; round < SOLO_ROUNDS; round++) {
      const next = screen.queryByRole('button', { name: 'Next round' });
      if (next) fireEvent.click(next);
      else press();
      press();
    }

    advance(1000);

    expect(onFinish.mock.calls[0]?.[0]).toMatchObject({ outcome: 'lose' });
  });

  it('remembers the best average between visits', () => {
    renderGame();
    for (let round = 0; round < SOLO_ROUNDS; round++) playRound(0);

    expect(window.localStorage.getItem('bentolino:best-time:reaction-test:average')).not.toBeNull();
  });

  it('shows whose turn it is in a two-player game and compares the players', () => {
    const onFinish = renderGame('local');
    expect(screen.getByText('Player 1, press the pad to start your round.')).toBeTruthy();

    for (let round = 0; round < 6; round++) playRound(round % 2 === 0 ? 0 : 300);
    advance(1000);

    expect(onFinish.mock.calls[0]?.[0]).toMatchObject({ outcome: 'win' });
  });

  it('stops the wait timer when the game is closed', () => {
    const clearSpy = vi.spyOn(window, 'clearTimeout');

    const { unmount } = render(
      <I18nProvider>
        <ReactionTest {...GAME_PROPS_STUB} mode="solo" />
      </I18nProvider>
    );

    press();
    unmount();

    expect(clearSpy).toHaveBeenCalled();
  });
});
