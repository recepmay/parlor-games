import type { Difficulty } from '@/types/game';

import { opponentOf, type Player } from '@/libraries/utilities/two-player';

export type Attempt = { kind: 'early' } | { kind: 'valid'; milliseconds: number };
export type GameMode = 'local' | 'solo';
export type Phase = 'finished' | 'idle' | 'shown' | 'signal' | 'waiting';

export interface ReactionState {
  attempts: Record<Player, readonly Attempt[]>;
  /** The most recent attempt and who made it, shown until the next round starts. */
  lastAttempt: null | { attempt: Attempt; player: Player };
  mode: GameMode;
  phase: Phase;
  /** Whose turn it is, or whose turn it was while the result is showing. */
  player: Player;
  roundsPerPlayer: number;
  /** How long the screen waits before the signal, for the round in progress. */
  waitMilliseconds: number;
}

export interface Summary {
  /** The average, counting every false start as the penalty time. Null before any attempt. */
  averageMilliseconds: null | number;
  /** The fastest valid reaction. Null when there is none. */
  bestMilliseconds: null | number;
  falseStarts: number;
}

export const SOLO_ROUNDS = 5;
export const LOCAL_ROUNDS_PER_PLAYER = 3;
/** A false start counts as this reaction time, so cheating by clicking early never pays. */
export const PENALTY_MILLISECONDS = 1000;
export const MINIMUM_WAIT_MILLISECONDS = 1500;
export const MAXIMUM_WAIT_MILLISECONDS = 4000;

/** A solo run is a win when the average is at or below this. */
export const WIN_AVERAGE_MILLISECONDS: Record<Difficulty, number> = {
  easy: 600,
  hard: 380,
  medium: 480,
};

export function createGame(mode: GameMode): ReactionState {
  return {
    attempts: { 1: [], 2: [] },
    lastAttempt: null,
    mode,
    phase: 'idle',
    player: 1,
    roundsPerPlayer: mode === 'local' ? LOCAL_ROUNDS_PER_PLAYER : SOLO_ROUNDS,
    waitMilliseconds: 0,
  };
}

/** The round the next press belongs to, counting from 1 for each player. */
export function currentRound(state: ReactionState): number {
  return Math.min(state.attempts[state.player].length + 1, state.roundsPerPlayer);
}

export function isSoloWin(state: ReactionState, difficulty: Difficulty): boolean {
  const average = summarise(state.attempts[1]).averageMilliseconds;
  return average !== null && average <= WIN_AVERAGE_MILLISECONDS[difficulty];
}

/**
 * The player pressed. Before the signal it is a false start. After it, `reactionMilliseconds`
 * is the time since the signal appeared.
 */
export function press(state: ReactionState, reactionMilliseconds: number): ReactionState {
  if (state.phase !== 'waiting' && state.phase !== 'signal') return state;
  const attempt: Attempt =
    state.phase === 'waiting'
      ? { kind: 'early' }
      : { kind: 'valid', milliseconds: Math.max(0, Math.round(reactionMilliseconds)) };
  const player = state.player;
  const attempts = { ...state.attempts, [player]: [...state.attempts[player], attempt] };
  const isDone =
    attempts[1].length >= roundsFor(state, 1) && attempts[2].length >= roundsFor(state, 2);
  return {
    ...state,
    attempts,
    lastAttempt: { attempt, player },
    phase: isDone ? 'finished' : 'shown',
    player: state.mode === 'local' ? opponentOf(player) : player,
  };
}

/** The wait is over and the screen changes colour. */
export function showSignal(state: ReactionState): ReactionState {
  return state.phase === 'waiting' ? { ...state, phase: 'signal' } : state;
}

/** Starts the wait for the next round. Does nothing while a round is already under way. */
export function startRound(state: ReactionState, random: number): ReactionState {
  if (state.phase !== 'idle' && state.phase !== 'shown') return state;
  return { ...state, phase: 'waiting', waitMilliseconds: waitFromRandom(random) };
}

export function summarise(attempts: readonly Attempt[]): Summary {
  const valid = attempts.flatMap((attempt) =>
    attempt.kind === 'valid' ? [attempt.milliseconds] : []
  );
  const falseStarts = attempts.length - valid.length;
  const total =
    valid.reduce((sum, milliseconds) => sum + milliseconds, 0) + falseStarts * PENALTY_MILLISECONDS;
  return {
    averageMilliseconds: attempts.length > 0 ? Math.round(total / attempts.length) : null,
    bestMilliseconds: valid.length > 0 ? Math.min(...valid) : null,
    falseStarts,
  };
}

/** A waiting time from a random number between 0 and 1. */
export function waitFromRandom(random: number): number {
  const clamped = Math.min(Math.max(random, 0), 0.999999);
  return (
    MINIMUM_WAIT_MILLISECONDS +
    Math.floor(clamped * (MAXIMUM_WAIT_MILLISECONDS - MINIMUM_WAIT_MILLISECONDS))
  );
}

/** The player with the lower average, or null for a draw. */
export function winnerOf(state: ReactionState): null | Player {
  const first = summarise(state.attempts[1]).averageMilliseconds;
  const second = summarise(state.attempts[2]).averageMilliseconds;
  if (first === null || second === null || first === second) return null;
  return first < second ? 1 : 2;
}

function roundsFor(state: ReactionState, player: Player): number {
  return state.mode === 'solo' && player === 2 ? 0 : state.roundsPerPlayer;
}
