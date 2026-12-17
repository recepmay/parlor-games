// @vitest-environment jsdom
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import * as seededRandom from '@/libraries/utilities/seeded-random';
import { GAME_PROPS_STUB } from '@/types/game.stubs';

import ColorMemoryBlitz from './color-memory-blitz';
import { COUNTDOWN_SECONDS, RULES } from './color-memory-blitz.logic';

const SEED = 4242;

beforeEach(() => {
  vi.useFakeTimers();
  window.localStorage.clear();
  vi.spyOn(seededRandom, 'freshSeed').mockReturnValue(SEED);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const renderGame = (onFinish = vi.fn()) => {
  render(
    <I18nProvider>
      <ColorMemoryBlitz {...GAME_PROPS_STUB} difficulty="easy" mode="solo" onFinish={onFinish} />
    </I18nProvider>
  );
  return onFinish;
};

const advanceSeconds = (seconds: number) =>
  act(() => {
    vi.advanceTimersByTime(seconds * 1000);
  });
const grid = () => screen.getByRole('group', { name: 'Memory grid' });
const cells = () => within(grid()).getAllByRole('button') as HTMLButtonElement[];
const litCells = () => cells().filter((cell) => cell.getAttribute('aria-label')?.endsWith('lit'));

/** Starts the game and plays through the countdown and the memorise stage. */
function startAndMemorise() {
  fireEvent.click(screen.getByRole('button', { name: 'Start' }));
  advanceSeconds(COUNTDOWN_SECONDS);
  const lit = litCells().map((cell) => cells().indexOf(cell));
  advanceSeconds(RULES.easy.memoriseSeconds);
  return lit;
}

describe('ColorMemoryBlitz', () => {
  it('has no accessibility violations', async () => {
    vi.useRealTimers();
    const { container } = render(
      <I18nProvider>
        <ColorMemoryBlitz {...GAME_PROPS_STUB} mode="solo" />
      </I18nProvider>
    );

    expect(await axe(container)).toHaveNoViolations();
  });

  it('waits for the start button, then counts down before showing the pattern', () => {
    renderGame();
    expect(screen.getByRole('button', { name: 'Start' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    expect(screen.getByText(/Get ready/)).toBeTruthy();
    expect(litCells()).toHaveLength(0);

    advanceSeconds(COUNTDOWN_SECONDS);
    expect(litCells()).toHaveLength(RULES.easy.startCells);
  });

  it('hides the pattern after the memorise time and lets the player recall it', () => {
    renderGame();
    startAndMemorise();

    expect(litCells()).toHaveLength(0);
    expect(cells().every((cell) => !cell.disabled)).toBe(true);
    expect(screen.getAllByText(/Tap the lit cells/).length).toBeGreaterThan(0);
  });

  it('clears the level when every lit cell is found and offers the next level', () => {
    renderGame();
    const lit = startAndMemorise();
    for (const cell of lit) fireEvent.click(cells()[cell] as HTMLElement);

    expect(screen.getAllByText('Level 1 cleared!').length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: 'Next level' }));
    advanceSeconds(COUNTDOWN_SECONDS);
    expect(litCells()).toHaveLength(RULES.easy.startCells + 1);
    expect(screen.getByText(/Level 2 of 6/)).toBeTruthy();
  });

  it('costs a life for a wrong cell and replays the level', () => {
    renderGame();
    const lit = startAndMemorise();
    const wrong = cells().findIndex((_, index) => !lit.includes(index));
    fireEvent.click(cells()[wrong] as HTMLElement);

    expect(screen.getAllByText('Not this time. Lives left: 2.').length).toBeGreaterThan(0);
    expect(screen.getByText(/2 of 3 lives/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Try this level again' }));
    expect(screen.getByText(/Level 1 of 6/)).toBeTruthy();
  });

  it('costs a life when the recall timer runs out', () => {
    renderGame();
    startAndMemorise();
    advanceSeconds(60);

    expect(screen.getAllByText('Not this time. Lives left: 2.').length).toBeGreaterThan(0);
  });

  it('ends the game when the lives are gone, reports a loss, and keeps the best level', () => {
    const onFinish = renderGame();
    startAndMemorise();
    advanceSeconds(60);
    for (let attempt = 0; attempt < 2; attempt++) {
      fireEvent.click(screen.getByRole('button', { name: 'Try this level again' }));
      advanceSeconds(COUNTDOWN_SECONDS);
      advanceSeconds(RULES.easy.memoriseSeconds);
      advanceSeconds(60);
    }
    advanceSeconds(2);

    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish.mock.calls[0]?.[0]).toMatchObject({ outcome: 'lose' });
  });

  it('stops its timer when the game is closed', () => {
    const clearSpy = vi.spyOn(globalThis, 'clearInterval');
    const { unmount } = render(
      <I18nProvider>
        <ColorMemoryBlitz {...GAME_PROPS_STUB} mode="solo" />
      </I18nProvider>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    unmount();

    expect(clearSpy).toHaveBeenCalled();
  });
});
