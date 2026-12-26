// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { StrictMode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { OwnLinkMatch } from '@/libraries/utilities/online/link-match';

import { useLinkMatch } from './use-link-match';

const OPENED: OwnLinkMatch = {
  hasTurn: false,
  id: 'abc12345',
  isOver: false,
  moves: [{ payload: { index: 3 }, seat: 1 }],
  names: ['Ada', 'Bo'],
  seat: 2,
  slug: 'mancala',
};

describe('useLinkMatch', () => {
  beforeEach(() => window.localStorage.clear());

  it('plays the moves so far back to the game', () => {
    const { result } = renderHook(() => useLinkMatch(OPENED));
    const listener = vi.fn();
    result.current.online.subscribe(listener);
    expect(listener).toHaveBeenCalledExactlyOnceWith({ index: 3 }, 'seat-1');
    expect(result.current.online.localSeatId).toBe('seat-2');
  });

  it('adds and keeps every move once, also two before the next render', () => {
    const { result } = renderHook(() => useLinkMatch(OPENED), { wrapper: StrictMode });

    act(() => {
      result.current.online.send({ index: 8 }, 1);
      result.current.online.send({ index: 9 }, 2);
    });

    expect(result.current.match.moves.map(({ payload }) => payload.index)).toEqual([3, 8, 9]);
    act(() => result.current.finish());
    expect(result.current.match).toMatchObject({ isOver: true, seat: 2 });
    expect(window.localStorage.getItem('bentolino:link-matches')).toContain('1.3_2.8_2.9');
  });
});
