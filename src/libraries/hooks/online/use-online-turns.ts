'use client';

import { useCallback, useEffect, useRef } from 'react';
import { flushSync } from 'react-dom';

import type { Player } from '@/libraries/utilities/game/two-player';
import type { OnlineMatch } from '@/types/game';

import { playerOfSeat } from '@/libraries/utilities/online/online-moves';

export interface OnlineTurnsOptions<Move> {
  online: OnlineMatch | undefined;
  /** Applies a move another person made, if it is legal for that player right now. */
  onRemoteMove: (move: Move, player: Player) => void;
  /** Checks the shape of a payload from the network. Returns null for anything that is not a move. */
  parseMove: (payload: unknown) => Move | null;
}

/**
 * The online half of a turn game. It listens for the other person's moves, hands each one to the
 * game after checking its shape, and sends the moves this person makes. The game keeps its rules in
 * one place: `onRemoteMove` is the same function a local move goes through, with the player named.
 *
 * Many moves can come at once, above all after a refresh, when the whole match is played back. They
 * are applied one render at a time, so `onRemoteMove` always sees the position the last one left.
 */
export function useOnlineTurns<Move>({
  online,
  onRemoteMove,
  parseMove,
}: OnlineTurnsOptions<Move>) {
  const movesMade = useRef(0);
  // The newest versions are read from refs, so the subscription is made once per match.
  const latestRemoteMove = useRef(onRemoteMove);
  const latestParse = useRef(parseMove);
  const waitingMoves = useRef<Array<{ move: Move; player: Player }>>([]);
  useEffect(() => {
    latestRemoteMove.current = onRemoteMove;
    latestParse.current = parseMove;
  });

  useEffect(() => {
    if (!online) return;

    const applyWaitingMoves = () => {
      for (let next = waitingMoves.current.shift(); next; next = waitingMoves.current.shift()) {
        const { move, player } = next;
        movesMade.current += 1;
        flushSync(() => latestRemoteMove.current(move, player));
      }
    };

    let isSubscribing = true;

    const stop = online.subscribe((payload, seatId) => {
      const move = latestParse.current(payload);
      if (!move) return;
      waitingMoves.current.push({ move, player: playerOfSeat(seatId) });
      if (!isSubscribing) applyWaitingMoves();
    });

    isSubscribing = false;
    // React cannot render while an effect is running, so the moves so far wait until it is done.
    queueMicrotask(applyWaitingMoves);

    return stop;
  }, [online]);

  const sendMove = useCallback(
    (move: Move) => {
      if (online?.isWatching) return;
      online?.send(move, movesMade.current);
      movesMade.current += 1;
    },
    [online]
  );

  /** The side the board is seen from. */
  const viewer: Player = online && !online.isWatching ? playerOfSeat(online.localSeatId) : 1;

  return {
    isOnline: online !== undefined,
    /** The side of this device, or null for somebody who is watching: it is never their turn. */
    localPlayer: online?.isWatching ? null : viewer,
    sendMove,
    viewer,
  };
}
