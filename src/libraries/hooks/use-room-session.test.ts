// @vitest-environment jsdom
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { broadcastRoomNetwork } from '@/libraries/utilities/room-network-broadcast';
import { hostRoom, type RoomSession } from '@/libraries/utilities/room-session';

import { useRoomSession } from './use-room-session';

const opened: RoomSession[] = [];

beforeEach(() => {
  sessionStorage.clear();
  window.history.replaceState(null, '', '/room/?network=local');
});
afterEach(() => {
  for (const session of opened.splice(0)) session.leave();
});

describe('useRoomSession', () => {
  it('never hands the moves of a new match to the game of the match before it', async () => {
    const host = await hostRoom({
      capacity: 2,
      code: 'HKSAAA',
      name: 'Ada',
      network: broadcastRoomNetwork,
    });
    opened.push(host);
    host.chooseGame({ difficulty: 'medium', gameSlug: 'nim', maxSeats: 2, minSeats: 2 });
    const { result, unmount } = renderHook(() => useRoomSession());
    act(() => result.current.open({ code: 'HKSAAA', name: 'Boris', role: 'guest' }));
    await waitFor(() => expect(result.current.state.phase).toBe('ready'));
    act(() => host.start());
    await waitFor(() => expect(result.current.online).not.toBeNull());
    const firstMatch = result.current.online;

    act(() => host.start());
    act(() => host.send({ kind: 'move', payload: { index: 1 }, turn: 0 }));
    await waitFor(() => expect(result.current.online).not.toBe(firstMatch));
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 50));
    });
    // The game of the first match can still be on screen for a moment, and start to listen late.
    const heardByFirst = vi.fn();
    const heardBySecond = vi.fn();
    firstMatch?.subscribe(heardByFirst);
    result.current.online?.subscribe(heardBySecond);

    expect(heardByFirst).not.toHaveBeenCalled();
    expect(heardBySecond).toHaveBeenCalledWith({ index: 1 }, 'seat-1');
    unmount();
  });
});
