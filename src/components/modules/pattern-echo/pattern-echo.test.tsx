// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { GAME_PROPS_STUB } from '@/types/game.stubs';

import PatternEcho from './pattern-echo';

vi.mock('./pattern-echo.logic', async (importOriginal) => {
  const original = await importOriginal<typeof import('./pattern-echo.logic')>();

  return {
    ...original,
    SETUPS: { ...original.SETUPS, easy: { goal: 2, stepMs: 100 } },
  };
});

beforeEach(() => {
  vi.useFakeTimers();
  // Every random pad is the first one: violet.
  vi.spyOn(Math, 'random').mockReturnValue(0.01);
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const renderGame = (onFinish = vi.fn()) => {
  render(
    <I18nProvider>
      <PatternEcho {...GAME_PROPS_STUB} onFinish={onFinish} />
    </I18nProvider>
  );

  return onFinish;
};

const wait = (milliseconds: number) =>
  act(() => {
    vi.advanceTimersByTime(milliseconds);
  });

const startGame = () => {
  fireEvent.click(screen.getByRole('button', { name: 'Start' }));
  wait(2000);
};

describe('Pattern Echo', () => {
  it('has no accessibility violations', async () => {
    vi.useRealTimers();

    const { container } = render(
      <I18nProvider>
        <PatternEcho {...GAME_PROPS_STUB} />
      </I18nProvider>
    );

    expect(await axe(container)).toHaveNoViolations();
  });

  it('keeps the pads locked until the sequence has been shown', () => {
    renderGame();
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));

    expect(screen.getByRole('button', { name: 'Violet' })).toBeDisabled();
    wait(2000);
    expect(screen.getByRole('button', { name: 'Violet' })).toBeEnabled();
  });

  it('adds one step after a correct round', () => {
    renderGame();
    startGame();

    fireEvent.click(screen.getByRole('button', { name: 'Violet' }));
    wait(1000);

    expect(screen.getByText('Level').nextSibling?.textContent).toBe('2');
  });

  it('ends the game on a wrong pad and reports the levels cleared', () => {
    const onFinish = renderGame();
    startGame();

    fireEvent.click(screen.getByRole('button', { name: 'Orange' }));

    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ outcome: 'lose' }));
    expect(screen.getByRole('button', { name: 'Violet' })).toBeDisabled();
  });

  it('wins after the goal level is repeated correctly, and remembers the best level', () => {
    const onFinish = renderGame();
    startGame();

    fireEvent.click(screen.getByRole('button', { name: 'Violet' }));
    wait(4000);
    fireEvent.click(screen.getByRole('button', { name: 'Violet' }));
    fireEvent.click(screen.getByRole('button', { name: 'Violet' }));

    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ outcome: 'win' }));
    expect(window.localStorage.getItem('bentolino:best:pattern-echo:easy')).toBe('2');
  });

  it('answers the number keys', () => {
    const onFinish = renderGame();
    startGame();

    fireEvent.keyDown(window, { key: '2' });

    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ outcome: 'lose' }));
  });
});
