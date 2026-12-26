// @vitest-environment jsdom
import type { ReactNode } from 'react';

import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { RoomState } from '@/libraries/hooks/online/use-room-session';
import type { RoomSeat } from '@/types/room';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { createMoveInbox } from '@/libraries/utilities/online/move-inbox';

import { useRoundResult } from './use-round-result';

const ADA: RoomSeat = { id: 'seat-1', isConnected: true, kind: 'human', name: 'Ada', tone: 'you' };
const BORIS: RoomSeat = { ...ADA, id: 'seat-2', name: 'Boris', tone: 'cpu' };

const inMatch = (matchId: number, opponent: RoomSeat = BORIS): RoomState => ({
  isHost: true,
  isReconnecting: false,
  isWatching: false,
  localSeatId: 'seat-1',
  match: { inbox: createMoveInbox(), matchId, playback: 1, roster: [ADA, BORIS], seed: 1 },
  phase: 'ready',
  room: {
    capacity: 2,
    code: 'K7MQ2X',
    difficulty: 'medium',
    gameSlug: 'nim',
    hostSeatId: 'seat-1',
    matchId,
    maxSeats: 2,
    minSeats: 2,
    seats: [ADA, opponent],
    status: 'playing',
  },
  scores: {},
});

const wrapper = ({ children }: { children: ReactNode }) => <I18nProvider>{children}</I18nProvider>;

const openRound = (onlineState: RoomState) =>
  renderHook(
    () => useRoundResult({ isShared: false, isTurnGame: true, onlineState, runId: 0, slug: 'nim' }),
    { wrapper }
  );

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});

describe('useRoundResult', () => {
  it('counts an online match once, also when it is played back after a refresh', () => {
    const first = openRound(inMatch(1));
    act(() => first.result.current.handleFinish({ outcome: 'win' }));
    first.unmount();

    const afterRefresh = openRound(inMatch(1));
    act(() => afterRefresh.result.current.handleFinish({ outcome: 'win' }));

    expect(afterRefresh.result.current.result?.outcome).toBe('win');
    expect(afterRefresh.result.current.record.win).toBe(1);
  });

  it('counts the next match in the same room again', () => {
    const first = openRound(inMatch(1));
    act(() => first.result.current.handleFinish({ outcome: 'lose' }));
    const second = openRound(inMatch(2));
    act(() => second.result.current.handleFinish({ outcome: 'lose' }));

    expect(second.result.current.record.lose).toBe(2);
  });

  it('hands out a reward exactly when a result goes into the record', () => {
    const onCounted = vi.fn();

    const options = {
      isShared: false,
      isTurnGame: true,
      onCounted,
      onlineState: { phase: 'idle' as const },
      runId: 0,
    };

    const own = renderHook(() => useRoundResult({ ...options, slug: 'nim' }), {
      wrapper: I18nProvider,
    });

    act(() => void own.result.current.handleFinish({ outcome: 'win' }));
    act(() => void own.result.current.handleFinish({ outcome: 'win' }));
    expect(onCounted).toHaveBeenCalledExactlyOnceWith({ outcome: 'win' });

    const shared = renderHook(() => useRoundResult({ ...options, isShared: true, slug: 'nim' }), {
      wrapper: I18nProvider,
    });

    act(() => void shared.result.current.handleFinish({ outcome: 'win' }));
    expect(onCounted).toHaveBeenCalledOnce();
  });

  it('is won when the opponent is gone, but not while they may still come back', () => {
    const away = openRound(inMatch(1, { ...BORIS, isAway: true }));
    expect(away.result.current.result).toBeNull();

    const gone = openRound(inMatch(1, { ...BORIS, isConnected: false }));
    expect(gone.result.current.result?.outcome).toBe('win');
    expect(gone.result.current.record.win).toBe(1);
  });
});
