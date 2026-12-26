'use client';

import { useCallback, useMemo, useRef, useState } from 'react';

import type { OnlineMatch } from '@/types/game';

import {
  keepLinkMatch,
  type LinkMove,
  type OwnLinkMatch,
} from '@/libraries/utilities/online/link-match';

const seatIdOf = (seat: number) => `seat-${seat}`;

/**
 * Plays a match that goes back and forth in a link. To the game it looks like any online match: the
 * moves so far are played back at the start, and every move made here is added and kept.
 */
export function useLinkMatch(opened: OwnLinkMatch) {
  const [match, setMatch] = useState(opened);
  // Two moves can be made before the next render, for example when a capture goes on.
  const latest = useRef(opened);

  const change = useCallback((next: (current: OwnLinkMatch) => OwnLinkMatch) => {
    latest.current = next(latest.current);
    keepLinkMatch(latest.current);
    setMatch(latest.current);
  }, []);

  const online = useMemo<OnlineMatch>(
    () => ({
      localSeatId: seatIdOf(opened.seat),
      readPrivateNote: () => null,
      send: (payload) =>
        change((current) => ({
          ...current,
          moves: [
            ...current.moves,
            { payload: payload as LinkMove['payload'], seat: current.seat },
          ],
        })),
      subscribe: (listener) => {
        opened.moves.forEach(({ payload, seat }) => listener(payload, seatIdOf(seat)));

        return () => undefined;
      },
      writePrivateNote: () => undefined,
    }),
    [change, opened]
  );

  return {
    finish: useCallback(() => change((current) => ({ ...current, isOver: true })), [change]),
    match,
    online,
    setTurn: useCallback(
      (hasTurn: boolean) => change((current) => ({ ...current, hasTurn })),
      [change]
    ),
  };
}
