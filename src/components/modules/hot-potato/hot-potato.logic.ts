import { opponentOf, type Player } from '@/libraries/utilities/game/two-player';

export const ROUNDS = 5;
export const MINIMUM_FUSE_SECONDS = 6;
export const MAXIMUM_FUSE_SECONDS = 16;

/** A player who has just received the potato has to wait this long before passing it on. */
export const PASS_COOLDOWN_MILLISECONDS = 250;

export type Phase = 'boom' | 'finished' | 'ready' | 'running';

export interface PotatoState {
  elapsedMilliseconds: number;
  /** Time until the potato goes off. The players do not see it. */
  fuseMilliseconds: number;
  /** Milliseconds since the potato last changed hands. */
  heldMilliseconds: number;
  holder: Player;
  /** Who lost each round that has been played. */
  losers: readonly Player[];
  passes: number;
  phase: Phase;
  round: number;
}

/** Moves the clock on. When the fuse runs out, whoever holds the potato loses the round. */
export function advance(state: PotatoState, deltaMilliseconds: number): PotatoState {
  if (state.phase !== 'running' || deltaMilliseconds <= 0) return state;
  const elapsed = state.elapsedMilliseconds + deltaMilliseconds;

  if (elapsed < state.fuseMilliseconds) {
    return {
      ...state,
      elapsedMilliseconds: elapsed,
      heldMilliseconds: state.heldMilliseconds + deltaMilliseconds,
    };
  }

  return {
    ...state,
    elapsedMilliseconds: state.fuseMilliseconds,
    losers: [...state.losers, state.holder],
    phase: 'boom',
  };
}

/** How fast the potato ticks, as a share of the fuse that has burned, from 0 to 1. */
export function burnedShare(state: PotatoState): number {
  if (state.fuseMilliseconds <= 0) return 0;

  return Math.min(1, state.elapsedMilliseconds / state.fuseMilliseconds);
}

export function createMatch(): PotatoState {
  return {
    elapsedMilliseconds: 0,
    fuseMilliseconds: 0,
    heldMilliseconds: 0,
    holder: 1,
    losers: [],
    passes: 0,
    phase: 'ready',
    round: 1,
  };
}

/** A fuse length for a round. `random` returns a number from 0 up to but not including 1. */
export function fuseFromRandom(random: number): number {
  const seconds = MINIMUM_FUSE_SECONDS + random * (MAXIMUM_FUSE_SECONDS - MINIMUM_FUSE_SECONDS);

  return Math.round(seconds * 1000);
}

/** Moves on after a round: to the next one, or to the end of the match. */
export function nextRound(state: PotatoState): PotatoState {
  if (state.phase !== 'boom') return state;
  if (state.round >= ROUNDS) return { ...state, phase: 'finished' };

  return { ...state, phase: 'ready', round: state.round + 1 };
}

/** Passes the potato on. Only the player who holds it can, and not in the instant after receiving it. */
export function pass(state: PotatoState, player: Player): PotatoState {
  if (state.phase !== 'running' || state.holder !== player) return state;
  if (state.heldMilliseconds < PASS_COOLDOWN_MILLISECONDS) return state;

  return {
    ...state,
    heldMilliseconds: 0,
    holder: opponentOf(player),
    passes: state.passes + 1,
  };
}

/** How many rounds a player has won, which is how many the other player lost. */
export function roundsWon(state: PotatoState, player: Player): number {
  return state.losers.filter((loser) => loser !== player).length;
}

/** Lights the fuse. The player who starts the round alternates, beginning with player 1. */
export function startRound(state: PotatoState, random: number): PotatoState {
  if (state.phase !== 'ready') return state;

  return {
    ...state,
    elapsedMilliseconds: 0,
    fuseMilliseconds: fuseFromRandom(random),
    heldMilliseconds: 0,
    holder: state.round % 2 === 1 ? 1 : 2,
    passes: 0,
    phase: 'running',
  };
}

export function winnerOf(state: PotatoState): null | Player {
  const first = roundsWon(state, 1);
  const second = roundsWon(state, 2);
  if (first === second) return null;

  return first > second ? 1 : 2;
}
