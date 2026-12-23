'use client';

import { useCallback, useEffect, useRef } from 'react';

import type { Player } from '@/libraries/utilities/two-player';
import type { OnlineMatch } from '@/types/game';

import { playerOfSeat } from '@/libraries/utilities/online-moves';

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
  useEffect(() => {
    latestRemoteMove.current = onRemoteMove;
    latestParse.current = parseMove;
  });

  useEffect(() => {
    if (!online) return;
    return online.subscribe((payload, seatId) => {
      const move = latestParse.current(payload);
      if (!move) return;
      movesMade.current += 1;
      latestRemoteMove.current(move, playerOfSeat(seatId));
    });
  }, [online]);

  const sendMove = useCallback(
    (move: Move) => {
      online?.send(move, movesMade.current);
      movesMade.current += 1;
    },
    [online]
  );

  return {
    isOnline: online !== undefined,
    localPlayer: (online ? playerOfSeat(online.localSeatId) : 1) as Player,
    sendMove,
  };
}
