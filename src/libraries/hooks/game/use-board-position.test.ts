// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { LOOK_BACK_DELAY_MILLISECONDS, useBoardPosition } from './use-board-position';

const createProgress = () => {
  let text = '';

  return {
    read: () => text,
    write: (next: string) => {
      text = next;
    },
  };
};

const options = (progress = createProgress()) => ({
  createStart: () => ({ count: 0 }),
  isOver: ({ count }: { count: number }) => count >= 10,
  progress,
});

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

describe('useBoardPosition', () => {
  it('takes back the last move of the person with the answer of the computer', () => {
    const { result } = renderHook(() => useBoardPosition(options()));
    expect(result.current.controls.canTakeBack).toBe(false);

    act(() => result.current.play({ count: 1 }));
    act(() => result.current.setPosition({ count: 2 }));
    act(() => result.current.play({ count: 3 }));
    act(() => result.current.setPosition({ count: 4 }));
    act(() => result.current.controls.takeBack());
    expect(result.current.position).toEqual({ count: 2 });
    expect(result.current.hasHelp).toBe(true);

    act(() => result.current.controls.takeBack());
    expect(result.current.position).toEqual({ count: 0 });
    expect(result.current.controls.canTakeBack).toBe(false);
  });

  it('takes nothing back once the game is over', () => {
    const { result } = renderHook(() => useBoardPosition(options()));
    act(() => result.current.play({ count: 10 }));
    expect(result.current.controls.canTakeBack).toBe(false);
  });

  it('goes on where it was after the page was closed, and still knows about the help', () => {
    const shared = options();
    const first = renderHook(() => useBoardPosition(shared));
    act(() => first.result.current.play({ count: 1 }));
    act(() => first.result.current.play({ count: 2 }));
    act(() => first.result.current.controls.takeBack());
    first.unmount();

    const second = renderHook(() => useBoardPosition(shared));
    expect(second.result.current.position).toEqual({ count: 1 });
    expect(second.result.current.hasHelp).toBe(true);
  });

  it('walks through a finished game, and lets nobody move meanwhile', () => {
    const { result } = renderHook(() =>
      useBoardPosition({
        ...options(),
        suggest: ({ count }) => ({ count: count === 0 ? 1 : 7 }),
      })
    );

    act(() => result.current.play({ count: 1 }));
    expect(result.current.controls.review).toBeNull();
    act(() => result.current.setPosition({ count: 2 }));
    act(() => result.current.play({ count: 10 }));
    // The result has to be reported first.
    act(() => vi.advanceTimersByTime(LOOK_BACK_DELAY_MILLISECONDS - 1));
    expect(result.current.controls.review).toBeNull();
    act(() => vi.advanceTimersByTime(1));
    expect(result.current.controls.review).toMatchObject({ move: 3, moveCount: 3 });

    act(() => result.current.controls.review?.showMove(1));
    expect(result.current.position).toEqual({ count: 1 });
    expect(result.current.isReviewing).toBe(true);
    act(() => result.current.play({ count: 5 }));
    act(() => result.current.setPosition({ count: 5 }));
    expect(result.current.position).toEqual({ count: 1 });

    act(() => result.current.controls.review?.toggleAdvice());
    expect(result.current.position).toEqual({ count: 7 });
    expect(result.current.controls.review?.advice).toBe('other');
    act(() => result.current.controls.review?.showMove(0));
    expect(result.current.controls.review?.advice).toBeNull();
    act(() => result.current.controls.review?.toggleAdvice());
    expect(result.current.controls.review?.advice).toBe('same');

    act(() => result.current.controls.review?.showMove(3));
    expect(result.current.position).toEqual({ count: 10 });
    expect(result.current.isReviewing).toBe(false);
  });

  it('leaves moves that were taken back out of the review', () => {
    const { result } = renderHook(() => useBoardPosition(options()));
    act(() => result.current.play({ count: 1 }));
    act(() => result.current.setPosition({ count: 2 }));
    act(() => result.current.controls.takeBack());
    act(() => result.current.play({ count: 10 }));
    act(() => vi.advanceTimersByTime(LOOK_BACK_DELAY_MILLISECONDS));
    expect(result.current.controls.review?.moveCount).toBe(1);
  });
});
