export interface FingerState {
  /** Players who pressed too early in the current round. They cannot win it. */
  lockedOut: readonly PlayerIndex[];
  /** The winner of the match, once there is one. */
  matchWinner: null | PlayerIndex;
  /** What happened in the round that just ended. */
  outcome: null | RoundOutcome;
  phase: Phase;
  playerCount: number;
  round: number;
  /** Rounds won so far, minus one for each false start, never below zero. */
  scores: readonly number[];
  waitMilliseconds: number;
}

export type Phase = 'finished' | 'ready' | 'roundOver' | 'signal' | 'waiting';

/** Players are numbered from 0. */
export type PlayerIndex = number;

export interface RoundOutcome {
  /** Players who pressed too early in this round, in order. */
  earlyPlayers: readonly PlayerIndex[];
  /** The player who won the round, or null when every player pressed too early. */
  winner: null | PlayerIndex;
  /** How long after the signal the winner pressed. Null when nobody won the round. */
  winnerMilliseconds: null | number;
}

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 4;
export const ROUNDS_TO_WIN = 3;
export const MINIMUM_WAIT_MILLISECONDS = 2000;
export const MAXIMUM_WAIT_MILLISECONDS = 5000;
/** The keys of the players, in order, for devices with a keyboard. */
export const PLAYER_KEYS: readonly string[] = ['a', 'l', 'z', 'm'];

/** The players who can still win the current round. */
export function activePlayers(state: FingerState): PlayerIndex[] {
  return Array.from({ length: state.playerCount }, (_, index) => index).filter(
    (index) => !state.lockedOut.includes(index)
  );
}

export function createMatch(playerCount: number): FingerState {
  const count = Math.min(Math.max(Math.round(playerCount), MIN_PLAYERS), MAX_PLAYERS);
  return {
    lockedOut: [],
    matchWinner: null,
    outcome: null,
    phase: 'ready',
    playerCount: count,
    round: 1,
    scores: Array.from({ length: count }, () => 0),
    waitMilliseconds: 0,
  };
}

/** The keyboard key of a player, upper case for display. */
export function keyOf(player: PlayerIndex): string {
  return (PLAYER_KEYS[player] ?? '').toUpperCase();
}

/** Which player a key belongs to, or null. */
export function playerForKey(key: string, playerCount: number): null | PlayerIndex {
  const index = PLAYER_KEYS.indexOf(key.toLowerCase());
  return index >= 0 && index < playerCount ? index : null;
}

/**
 * A player pressed their button. Before the signal it is a false start: the player loses a point
 * and cannot win this round. After the signal the first press wins the round.
 */
export function pressButton(
  state: FingerState,
  player: PlayerIndex,
  reactionMilliseconds: number
): FingerState {
  if (state.phase !== 'waiting' && state.phase !== 'signal') return state;
  if (player < 0 || player >= state.playerCount || state.lockedOut.includes(player)) return state;

  if (state.phase === 'waiting') return falseStart(state, player);

  const scores = state.scores.map((score, index) => (index === player ? score + 1 : score));
  const matchWinner =
    scores[player] !== undefined && scores[player] >= ROUNDS_TO_WIN ? player : null;
  return {
    ...state,
    matchWinner,
    outcome: {
      earlyPlayers: state.lockedOut,
      winner: player,
      winnerMilliseconds: Math.max(0, Math.round(reactionMilliseconds)),
    },
    phase: matchWinner === null ? 'roundOver' : 'finished',
    scores,
  };
}

export function showSignal(state: FingerState): FingerState {
  return state.phase === 'waiting' ? { ...state, phase: 'signal' } : state;
}

/** Starts the countdown of a round. Works at the start of a round and after one has ended. */
export function startRound(state: FingerState, random: number): FingerState {
  if (state.phase !== 'ready' && state.phase !== 'roundOver') return state;
  return {
    ...state,
    lockedOut: [],
    outcome: null,
    phase: 'waiting',
    round:
      state.phase === 'roundOver' && state.outcome?.winner !== null ? state.round + 1 : state.round,
    waitMilliseconds: waitFromRandom(random),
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

function falseStart(state: FingerState, player: PlayerIndex): FingerState {
  const scores = state.scores.map((score, index) =>
    index === player ? Math.max(0, score - 1) : score
  );
  const lockedOut = [...state.lockedOut, player];
  const everyoneOut = lockedOut.length >= state.playerCount;
  return {
    ...state,
    lockedOut,
    outcome: everyoneOut
      ? { earlyPlayers: lockedOut, winner: null, winnerMilliseconds: null }
      : null,
    phase: everyoneOut ? 'roundOver' : 'waiting',
    scores,
  };
}
