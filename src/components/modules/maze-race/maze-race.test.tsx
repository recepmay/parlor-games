// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { LOCAL_GAME_PROPS_STUB } from '@/types/game.stubs';

import MazeRace from './maze-race';
import { createRace, MAZE_CELLS } from './maze-race.logic';

vi.mock('./maze-race.logic', async (importOriginal) => {
  const original = await importOriginal<typeof import('./maze-race.logic')>();

  return { ...original, createRace: vi.fn(original.createRace) };
});

beforeEach(() => {
  vi.useFakeTimers();
  HTMLCanvasElement.prototype.getContext = () => null;
});

afterEach(() => {
  vi.useRealTimers();
  vi.mocked(createRace).mockReset();
});

const renderGame = (onFinish = vi.fn()) => {
  const view = render(
    <I18nProvider>
      <MazeRace {...LOCAL_GAME_PROPS_STUB} onFinish={onFinish} />
    </I18nProvider>
  );

  return { onFinish, view };
};

const startRace = () => fireEvent.click(screen.getByRole('button', { name: 'Start' }));

/** A maze with no inner walls and the players just below the exit, so that a single key press wins. */
async function openMazeNextToExit() {
  const original = await vi.importActual<typeof import('./maze-race.logic')>('./maze-race.logic');
  const cells = MAZE_CELLS.medium;
  const base = original.createRace('medium', () => 0.5);

  return {
    ...base,
    maze: { columns: cells, openings: Array<number>(cells * cells).fill(15), rows: cells },
    positions: { 1: base.finishCell + cells, 2: base.finishCell + cells * 2 },
  };
}

describe('MazeRace', () => {
  it('has no accessibility violations', async () => {
    vi.useRealTimers();
    const { view } = renderGame();

    expect(await axe(view.container)).toHaveNoViolations();
  });

  it('offers three maze sizes before the race and builds a new maze when one is chosen', () => {
    renderGame();
    expect(screen.getAllByRole('radio')).toHaveLength(3);
    const before = vi.mocked(createRace).mock.calls.length;

    fireEvent.click(screen.getByRole('radio', { name: /Large/ }));

    expect(vi.mocked(createRace).mock.calls.length).toBe(before + 1);
    expect(vi.mocked(createRace).mock.lastCall?.[0]).toBe('large');
  });

  it('keeps the pad buttons off until the race starts, and takes the size choice away once it has', () => {
    renderGame();
    expect(screen.getByRole('button', { name: 'Player 1 Up' })).toBeDisabled();

    startRace();

    expect(screen.getByRole('button', { name: 'Player 1 Up' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Player 2 Up' })).toBeEnabled();
    expect(screen.queryAllByRole('radio')).toHaveLength(0);
  });

  it('keeps no race going before the start button is pressed', () => {
    renderGame();

    fireEvent.keyDown(window, { key: 'w' });

    expect(screen.getByText('Press Start, then race to the exit.')).toBeInTheDocument();
  });

  it('is won by the first player to reach the exit, and reports it once', async () => {
    const race = await openMazeNextToExit();
    vi.mocked(createRace).mockImplementation(() => race);
    const { onFinish } = renderGame();
    startRace();

    fireEvent.keyDown(window, { key: 'w' });

    expect(screen.getByText(/Player 1 reached the exit/)).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'ArrowUp' });
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ outcome: 'win' }));
  });

  it('reports a win for player 2 as a loss, which the template shows as "Player 2 wins"', async () => {
    const race = await openMazeNextToExit();
    const swapped = { ...race, positions: { 1: race.positions[2], 2: race.positions[1] } };
    vi.mocked(createRace).mockImplementation(() => swapped);
    const { onFinish } = renderGame();
    startRace();

    fireEvent.keyDown(window, { key: 'ArrowUp' });
    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ outcome: 'lose' }));
  });
});
