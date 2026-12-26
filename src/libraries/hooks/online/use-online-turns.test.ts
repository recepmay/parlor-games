// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import type { OnlineMatch } from '@/types/game';

import { createMoveInbox } from '@/libraries/utilities/online/move-inbox';
import { createOnlineMatchStub } from '@/libraries/utilities/online/online-match.stubs';
import { parseIndexMove } from '@/libraries/utilities/online/online-moves';

import { useOnlineTurns } from './use-online-turns';

const parseMove = (payload: unknown) => parseIndexMove(payload, 9);

describe('useOnlineTurns', () => {
  it('is the first player and not online when there is no room', () => {
    const { result } = renderHook(() =>
      useOnlineTurns({ online: undefined, onRemoteMove: vi.fn(), parseMove })
    );

    expect(result.current.isOnline).toBe(false);
    expect(result.current.localPlayer).toBe(1);
  });

  it('knows which player this device is', () => {
    const { online } = createOnlineMatchStub('seat-2');

    const { result } = renderHook(() =>
      useOnlineTurns({ online, onRemoteMove: vi.fn(), parseMove })
    );

    expect(result.current.isOnline).toBe(true);
    expect(result.current.localPlayer).toBe(2);
  });

  it('hands valid remote moves to the game with the player who made them', () => {
    const stub = createOnlineMatchStub('seat-1');
    const onRemoteMove = vi.fn();
    renderHook(() => useOnlineTurns({ online: stub.online, onRemoteMove, parseMove }));

    act(() => stub.deliver({ index: 4 }, 'seat-2'));

    expect(onRemoteMove).toHaveBeenCalledWith({ index: 4 }, 2);
  });

  it('drops payloads that are not moves', () => {
    const stub = createOnlineMatchStub('seat-1');
    const onRemoteMove = vi.fn();
    renderHook(() => useOnlineTurns({ online: stub.online, onRemoteMove, parseMove }));

    act(() => stub.deliver({ index: 40 }, 'seat-2'));
    act(() => stub.deliver('hello', 'seat-2'));

    expect(onRemoteMove).not.toHaveBeenCalled();
  });

  it('numbers the moves it sends after the ones it has seen', () => {
    const stub = createOnlineMatchStub('seat-1');

    const { result } = renderHook(() =>
      useOnlineTurns({ online: stub.online, onRemoteMove: vi.fn(), parseMove })
    );

    act(() => result.current.sendMove({ index: 0 }));
    act(() => stub.deliver({ index: 1 }, 'seat-2'));
    act(() => result.current.sendMove({ index: 2 }));

    expect(stub.send).toHaveBeenNthCalledWith(1, { index: 0 }, 0);
    expect(stub.send).toHaveBeenNthCalledWith(2, { index: 2 }, 2);
  });

  it('applies moves that come in one burst one after the other, each to the position before it', async () => {
    const inbox = createMoveInbox();
    for (const index of [1, 2, 3]) inbox.push({ payload: { index }, seatId: 'seat-2' });

    const online: OnlineMatch = {
      ...createOnlineMatchStub('seat-1').online,
      subscribe: inbox.subscribe,
    };

    // Like the turn games, this keeps its position in state and reads it from the last render.
    const useGame = () => {
      const [moves, setMoves] = useState<readonly number[]>([]);
      useOnlineTurns({
        online,
        onRemoteMove: (move) => setMoves([...moves, move.index]),
        parseMove,
      });

      return moves;
    };

    const { result } = renderHook(useGame);
    await act(async () => Promise.resolve());
    expect(result.current).toEqual([1, 2, 3]);

    act(() => {
      inbox.push({ payload: { index: 4 }, seatId: 'seat-2' });
      inbox.push({ payload: { index: 5 }, seatId: 'seat-2' });
    });
    expect(result.current).toEqual([1, 2, 3, 4, 5]);
  });

  it('has no side and sends nothing for somebody who is watching, but hears every move', () => {
    const stub = createOnlineMatchStub('seat-3');
    const online: OnlineMatch = { ...stub.online, isWatching: true };
    const onRemoteMove = vi.fn();
    const { result } = renderHook(() => useOnlineTurns({ online, onRemoteMove, parseMove }));
    expect(result.current.localPlayer).toBeNull();

    act(() => result.current.sendMove({ index: 1 }));
    expect(stub.send).not.toHaveBeenCalled();
    act(() => stub.deliver({ index: 4 }, 'seat-2'));
    expect(onRemoteMove).toHaveBeenCalledWith({ index: 4 }, 2);
  });
});
