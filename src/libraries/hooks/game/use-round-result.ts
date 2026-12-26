'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import type { GameSlug } from '@/libraries/constants/games';
import type { RoomState } from '@/libraries/hooks/online/use-room-session';
import type { GameResult } from '@/types/game';

import { useT } from '@/libraries/contexts/i18n-context';
import { useRecord } from '@/libraries/hooks/progress/use-record';
import { playSound } from '@/libraries/utilities/browser/sounds';
import { countFinishedGame } from '@/libraries/utilities/browser/statistics';
import { countResultOnce, matchName } from '@/libraries/utilities/online/room-memory';

export interface RoundResultOptions {
  /** False for a run that is no match of its own, such as one that was finished before. */
  isCounted?: boolean;
  /** True when the end of an earlier visit is only shown again. */
  isQuiet?: boolean;
  /** Between people who share a device, or watched from elsewhere: nobody's own result. */
  isShared: boolean;
  /** A game played move by move, which ends when the other person leaves. */
  isTurnGame: boolean;
  /** Called right after a result went into the record. Has to stay the same between renders. */
  onCounted?: (result: GameResult) => void;
  onlineState: RoomState;
  /** Goes up with every restart of a game that is not played online. */
  runId: number;
  slug: GameSlug;
}

/**
 * The result of the round being played, from the game itself or because the opponent left, and the
 * record it is counted in. Every run of a game, and every match of an online room, is one round.
 */
export function useRoundResult({
  isCounted = true,
  isQuiet = false,
  isShared,
  isTurnGame,
  onCounted,
  onlineState,
  runId,
  slug,
}: RoundResultOptions) {
  const { t } = useT();
  const { add, record } = useRecord(slug);

  const [finishedRound, setFinishedRound] = useState<null | {
    result: GameResult;
    roundKey: string;
  }>(null);

  const finishedRoundKey = useRef<null | string>(null);

  const room = onlineState.phase === 'ready' ? onlineState : null;
  const match = room?.match ?? null;
  const roundKey = `${runId}:${match?.matchId ?? 0}`;
  const onlineMatchName = room && match ? matchName(room.room.code, match.matchId) : null;
  const finishedResult = finishedRound?.roundKey === roundKey ? finishedRound.result : null;

  // A match between two ends when the other person leaves it: the one who stayed wins.
  const hasOpponentLeft =
    isTurnGame &&
    room !== null &&
    match !== null &&
    room.room.seats.some((seat) => seat.id !== room.localSeatId && !seat.isConnected);

  const forfeitResult: GameResult | null = hasOpponentLeft
    ? room.isWatching
      ? { headline: t('result.local.over'), outcome: 'draw', summary: t('room.playerLeft') }
      : { outcome: 'win', summary: t('room.opponentLeft') }
    : null;

  const count = useCallback(
    (counted: GameResult) => {
      // After a refresh a finished match is played back to its end, and must not count again.
      if (onlineMatchName !== null && !countResultOnce(onlineMatchName)) return;
      add(counted.outcome);
      onCounted?.(counted);
    },
    [add, onCounted, onlineMatchName]
  );

  // The game itself never reports a match the other person walked out of, so it is counted here.
  useEffect(() => {
    if (!hasOpponentLeft || finishedRoundKey.current === roundKey) return;
    finishedRoundKey.current = roundKey;
    if (!isShared) count({ outcome: 'win' });
  }, [count, hasOpponentLeft, isShared, roundKey]);

  /** Takes the first result of a round. Returns false for any other. */
  const handleFinish = useCallback(
    (next: GameResult): boolean => {
      if (finishedRoundKey.current === roundKey) return false;
      finishedRoundKey.current = roundKey;
      setFinishedRound({ result: next, roundKey });
      if (isCounted) countFinishedGame(slug);
      if (isCounted && !isShared) count(next);

      return true;
    },
    [count, isCounted, isShared, roundKey, slug]
  );

  // Heard once for every round. A new result object for the same round is not a new result.
  const result = finishedResult ?? forfeitResult;
  // A new best is good news even when it is not enough to win.
  const sound = isQuiet ? undefined : result?.isNewBest ? 'win' : result?.outcome;
  useEffect(() => {
    if (sound) playSound(sound);
  }, [roundKey, sound]);

  return { handleFinish, record, result, roundKey };
}
