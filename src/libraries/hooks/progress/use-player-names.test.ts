// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { PLAYER_NAME_MAX_LENGTH, usePlayerNames } from './use-player-names';

const STORAGE_KEY = 'bentolino:player-names';

describe('usePlayerNames', () => {
  beforeEach(() => window.localStorage.clear());

  it('keeps a name for the next visit', () => {
    const { result } = renderHook(() => usePlayerNames());

    act(() => result.current.setName(1, 'Grace'));

    expect(result.current.names[1]).toBe('Grace');
    expect(renderHook(() => usePlayerNames()).result.current.names[1]).toBe('Grace');
  });

  it('cuts off a name that is too long', () => {
    const { result } = renderHook(() => usePlayerNames());

    act(() => result.current.setName(0, 'x'.repeat(PLAYER_NAME_MAX_LENGTH + 5)));

    expect(result.current.names[0]).toHaveLength(PLAYER_NAME_MAX_LENGTH);
  });

  it('ignores a storage that holds something else', () => {
    window.localStorage.setItem(STORAGE_KEY, '[4, "Ada"]');
    expect(renderHook(() => usePlayerNames()).result.current.names).toEqual(['', 'Ada']);

    window.localStorage.setItem(STORAGE_KEY, 'not a list');
    expect(renderHook(() => usePlayerNames()).result.current.names).toEqual([]);
  });
});
