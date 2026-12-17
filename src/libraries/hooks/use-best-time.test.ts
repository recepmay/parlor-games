// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { useBestTime } from './use-best-time';

beforeEach(() => window.localStorage.clear());

describe('useBestTime', () => {
  it('starts without a best time', () => {
    const { result } = renderHook(() => useBestTime('test'));

    expect(result.current.best).toBeNull();
  });

  it('keeps the lowest time and says whether a time was a record', () => {
    const { result } = renderHook(() => useBestTime('test'));

    let isRecord = false;
    act(() => {
      isRecord = result.current.submit(300);
    });
    expect(isRecord).toBe(true);

    act(() => {
      isRecord = result.current.submit(350);
    });
    expect(isRecord).toBe(false);
    expect(result.current.best).toBe(300);

    act(() => {
      isRecord = result.current.submit(280);
    });
    expect(isRecord).toBe(true);
    expect(result.current.best).toBe(280);
  });

  it('remembers the best time on the next visit', () => {
    const first = renderHook(() => useBestTime('test'));
    act(() => {
      first.result.current.submit(250);
    });

    const second = renderHook(() => useBestTime('test'));

    expect(second.result.current.best).toBe(250);
  });

  it('keeps nothing without a key', () => {
    const { result } = renderHook(() => useBestTime(undefined));

    let isRecord = true;
    act(() => {
      isRecord = result.current.submit(100);
    });

    expect(isRecord).toBe(false);
    expect(result.current.best).toBeNull();
  });
});
