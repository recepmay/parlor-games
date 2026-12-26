// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { GAME_PROPS_STUB } from '@/types/game.stubs';

import TargetHunter from './target-hunter';
import { advance, type Play, type Target } from './target-hunter.logic';

vi.mock('./target-hunter.logic', async (importOriginal) => {
  const original = await importOriginal<typeof import('./target-hunter.logic')>();

  return { ...original, advance: vi.fn(original.advance) };
});

beforeEach(() => window.localStorage.clear());

afterEach(() => {
  vi.useRealTimers();
  vi.mocked(advance).mockReset();
});

const large: Target = { expiresAt: 99, id: 1, size: 'large', x: 30, y: 30 };
const small: Target = { expiresAt: 99, id: 2, size: 'small', x: 70, y: 40 };

/** Replaces the clock with one that shows these targets and does nothing else. */
const showTargets = (targets: Target[], overrides: Partial<Play> = {}) => {
  vi.mocked(advance).mockImplementation((play) => ({
    events: [],
    play: play.targets.length === 0 ? { ...play, targets, ...overrides } : play,
  }));
  act(() => {
    vi.advanceTimersByTime(20);
  });
};

const renderGame = (onFinish = vi.fn()) => {
  vi.useFakeTimers();
  render(
    <I18nProvider>
      <TargetHunter {...GAME_PROPS_STUB} onFinish={onFinish} />
    </I18nProvider>
  );
  fireEvent.click(screen.getByRole('button', { name: 'Start' }));

  return onFinish;
};

const field = () =>
  screen.getByRole('group', { name: 'Target Hunter play area' }).firstElementChild as HTMLElement;

const score = () => screen.getByText('Score').nextSibling?.textContent;

describe('TargetHunter', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(
      <I18nProvider>
        <TargetHunter {...GAME_PROPS_STUB} />
      </I18nProvider>
    );

    expect(await axe(container)).toHaveNoViolations();
  });

  it('shows the goal and the time limit before the start', () => {
    render(
      <I18nProvider>
        <TargetHunter {...GAME_PROPS_STUB} />
      </I18nProvider>
    );

    expect(screen.getByText('Press Start. Score 250 in 40 seconds to win.')).toBeInTheDocument();
    expect(screen.getByText('40 s')).toBeInTheDocument();
  });

  it('shows each target as a button that says what it is worth', () => {
    renderGame();

    showTargets([large, small]);

    expect(screen.getByRole('button', { name: 'Target, 10 points' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Target, 40 points' })).toBeInTheDocument();
  });

  it('scores the points of the target that was clicked and removes it', () => {
    renderGame();
    showTargets([large, small]);

    fireEvent.click(screen.getByRole('button', { name: 'Target, 40 points' }));

    expect(score()).toBe('40');
    expect(screen.queryByRole('button', { name: 'Target, 40 points' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Target, 10 points' })).toBeInTheDocument();
  });

  it('counts a click on the empty field as a miss, with a cost and a lower accuracy', () => {
    renderGame();
    showTargets([large]);
    fireEvent.click(screen.getByRole('button', { name: 'Target, 10 points' }));
    expect(score()).toBe('10');

    fireEvent.pointerDown(field());

    expect(score()).toBe('5');
    expect(screen.getByText('Accuracy 50%.')).toBeInTheDocument();
  });

  it('does not count a press on a target as a miss', () => {
    renderGame();
    showTargets([large]);

    fireEvent.pointerDown(screen.getByRole('button', { name: 'Target, 10 points' }));

    expect(screen.getByText('Accuracy 100%.')).toBeInTheDocument();
  });

  it('ignores clicks while paused', () => {
    renderGame();
    showTargets([large]);
    fireEvent.keyDown(window, { key: 'Escape' });

    fireEvent.click(screen.getByRole('button', { name: 'Target, 10 points' }));
    fireEvent.pointerDown(field());

    expect(score()).toBe('0');
  });

  it('counts the time down on the scoreboard', () => {
    renderGame();

    showTargets([], { elapsed: 12.4 });

    expect(screen.getByText('28 s')).toBeInTheDocument();
  });

  it('ends when the time is up, winning with enough points', () => {
    const onFinish = renderGame();
    vi.mocked(advance).mockImplementation((play) => ({
      events: ['over'],
      play: { ...play, elapsed: 40, hits: 10, score: 260, status: 'over', targets: [] },
    }));
    act(() => {
      vi.advanceTimersByTime(20);
    });
    act(() => {
      vi.advanceTimersByTime(800);
    });

    expect(screen.getByText("Time's up! 260 points, 100% accuracy.")).toBeInTheDocument();
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ outcome: 'win' }));
    expect(window.localStorage.getItem('bentolino:best:target-hunter:easy')).toBe('260');
  });

  it('loses when the time is up with too few points', () => {
    const onFinish = renderGame();
    vi.mocked(advance).mockImplementation((play) => ({
      events: ['over'],
      play: { ...play, elapsed: 40, score: 30, status: 'over', targets: [] },
    }));
    act(() => {
      vi.advanceTimersByTime(20);
    });
    act(() => {
      vi.advanceTimersByTime(800);
    });

    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ outcome: 'lose' }));
  });
});
