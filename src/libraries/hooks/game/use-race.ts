'use client';

import { useCallback, useEffect, useReducer } from 'react';

import type { Level } from '@/types/game';

import { initialRaceState, RACE_PROFILES, raceReducer } from '@/libraries/utilities/game/race';
import { chance, randomBetween } from '@/libraries/utilities/game/random';

export type Race = ReturnType<typeof useRace>;

interface UseRaceOptions {
  /** Multiplies the CPU's thinking time (long words take longer to type). */
  cpuDelayScale?: number;
  difficulty: Level;
  /** false for typed answers, where a wrong guess should not end your round. */
  lockoutOnWrong?: boolean;
  roundMs: number;
  rounds: number;
}

/** React wrapper around the pure race reducer: schedules the CPU's answer and the round timeout. */
export function useRace({
  cpuDelayScale = 1,
  difficulty,
  lockoutOnWrong = true,
  roundMs,
  rounds,
}: UseRaceOptions) {
  const [state, dispatch] = useReducer(raceReducer, initialRaceState);

  useEffect(() => {
    if (state.status !== 'playing') return;
    const profile = RACE_PROFILES[difficulty];
    const delay = randomBetween(profile.minMs, profile.maxMs) * cpuDelayScale;
    const correct = chance(profile.accuracy);

    const timers = [
      setTimeout(() => dispatch({ correct, type: 'cpu' }), delay),
      setTimeout(() => dispatch({ type: 'timeout' }), roundMs),
    ];

    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reschedule only when a new round starts
  }, [state.round, state.status]);

  const submit = useCallback(
    (correct: boolean) => dispatch({ correct, lockout: lockoutOnWrong, type: 'you' }),
    [lockoutOnWrong]
  );

  const next = useCallback(() => dispatch({ rounds, type: 'next' }), [rounds]);

  return { ...state, isLastRound: state.round === rounds - 1, next, roundMs, rounds, submit };
}
