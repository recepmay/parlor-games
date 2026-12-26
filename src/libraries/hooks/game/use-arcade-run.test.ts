// @vitest-environment jsdom
import { act, fireEvent, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useArcadeRun } from './use-arcade-run';

const setup = (goal = 10) => {
  const onFinish = vi.fn();
  const hook = renderHook(() => useArcadeRun({ goal, onFinish, storageKey: 'test-run' }));

  return { ...hook, onFinish };
};

beforeEach(() => {
  window.localStorage.clear();
  vi.useFakeTimers();
});

afterEach(() => vi.useRealTimers());

describe('useArcadeRun', () => {
  it('moves from ready to running, paused and back', () => {
    const { result } = setup();
    expect(result.current.phase).toBe('ready');

    act(() => result.current.start());
    expect(result.current.phase).toBe('running');

    act(() => result.current.pause());
    expect(result.current.phase).toBe('paused');

    act(() => result.current.resume());
    expect(result.current.phase).toBe('running');
  });

  it('tells when a score beat an earlier best one, but not for the first score ever', () => {
    const finishWith = (score: number) => {
      const { onFinish, result, unmount } = setup(100);
      act(() => {
        result.current.finish(score, () => '');
        vi.advanceTimersByTime(800);
      });
      unmount();

      return (onFinish.mock.calls[0]?.[0] as { isNewBest?: boolean }).isNewBest === true;
    };

    expect(finishWith(5)).toBe(false);
    expect(finishWith(8)).toBe(true);
    expect(finishWith(8)).toBe(false);
  });

  it('only pauses a running game', () => {
    const { result } = setup();

    act(() => result.current.pause());

    expect(result.current.phase).toBe('ready');
  });

  it('toggles with the P and Escape keys but not while waiting', () => {
    const { result } = setup();
    fireEvent.keyDown(window, { key: 'p' });
    expect(result.current.phase).toBe('ready');

    act(() => result.current.start());
    fireEvent.keyDown(window, { key: 'p' });
    expect(result.current.phase).toBe('paused');
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(result.current.phase).toBe('running');
  });

  it('pauses by itself when the window loses focus', () => {
    const { result } = setup();
    act(() => result.current.start());

    fireEvent.blur(window);

    expect(result.current.phase).toBe('paused');
  });

  it('reports a win at the goal and a loss below it, after a short delay', () => {
    const win = setup(10);
    act(() => win.result.current.start());
    act(() => {
      win.result.current.finish(10, (best) => `best ${best}`);
    });
    expect(win.onFinish).not.toHaveBeenCalled();
    act(() => {
      vi.advanceTimersByTime(800);
    });
    expect(win.onFinish).toHaveBeenCalledWith({ outcome: 'win', score: 10, summary: 'best 10' });

    const loss = setup(10);
    act(() => loss.result.current.start());
    act(() => {
      loss.result.current.finish(3, (best) => `best ${best}`);
    });
    act(() => {
      vi.advanceTimersByTime(800);
    });
    expect(loss.onFinish).toHaveBeenCalledWith({ outcome: 'lose', score: 3, summary: 'best 10' });
    expect(loss.result.current.phase).toBe('over');
  });

  it('flags a new best score and stops listening for pause keys once over', () => {
    const { result } = setup();
    act(() => result.current.start());

    let isRecord = false;
    act(() => {
      isRecord = result.current.finish(4, () => '');
    });
    fireEvent.keyDown(window, { key: 'p' });

    expect(isRecord).toBe(true);
    expect(result.current.best).toBe(4);
    expect(result.current.phase).toBe('over');
  });

  it('ends a run only once, however many times it is told to', () => {
    const { onFinish, result } = setup();
    act(() => result.current.start());

    act(() => {
      result.current.finish(3, () => 'first');
      result.current.finish(9, () => 'second');
    });
    act(() => {
      vi.advanceTimersByTime(800);
    });

    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish).toHaveBeenCalledWith({ outcome: 'lose', score: 3, summary: 'first' });
  });

  it('lets a game decide the outcome itself', () => {
    const { onFinish, result } = setup(10);
    act(() => result.current.start());

    act(() => {
      result.current.finish(1, () => 'cleared', 'win');
    });
    act(() => {
      vi.advanceTimersByTime(800);
    });

    expect(onFinish).toHaveBeenCalledWith({ outcome: 'win', score: 1, summary: 'cleared' });
  });
});
