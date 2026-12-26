import type { Difficulty } from '@/types/game';

import { opponentOf, type Player } from '@/libraries/utilities/game/two-player';

export const MIN_PILES = 2;
export const MAX_PILES = 6;
export const MIN_PILE_SIZE = 1;
export const MAX_PILE_SIZE = 9;

export interface NimPreset {
  id: 'classic' | 'large' | 'small';
  piles: readonly number[];
}

export const PRESETS: readonly NimPreset[] = [
  { id: 'small', piles: [3, 4, 5] },
  { id: 'classic', piles: [1, 3, 5, 7] },
  { id: 'large', piles: [2, 3, 5, 7, 9] },
];

export type MoveResult =
  | { ok: false; reason: 'finished' | 'noSuchPile' | 'tooFew' | 'tooMany' }
  | { ok: true; state: NimState };

export interface NimMove {
  count: number;
  pileIndex: number;
  player: Player;
}

export interface NimState {
  /** The last move made, for the move history. */
  history: readonly NimMove[];
  /** In misère play the player who takes the last object loses instead of winning. */
  misere: boolean;
  piles: readonly number[];
  status: 'playing' | 'won';
  turn: Player;
  winner: null | Player;
}

export type SetupResult =
  { ok: false; reason: 'pileCount' | 'pileSize' } | { ok: true; state: NimState };

/** Starts a game. Player 1 moves first. */
export function createNim(piles: readonly number[], misere: boolean): SetupResult {
  if (piles.length < MIN_PILES || piles.length > MAX_PILES) {
    return { ok: false, reason: 'pileCount' };
  }

  const sizesAreValid = piles.every(
    (size) => Number.isInteger(size) && size >= MIN_PILE_SIZE && size <= MAX_PILE_SIZE
  );

  if (!sizesAreValid) return { ok: false, reason: 'pileSize' };

  return {
    ok: true,
    state: { history: [], misere, piles: [...piles], status: 'playing', turn: 1, winner: null },
  };
}

export const remainingObjects = (state: NimState) =>
  state.piles.reduce((total, size) => total + size, 0);

/** Removes one or more objects from a single pile. The state that was passed in is never changed. */
export function takeObjects(state: NimState, pileIndex: number, count: number): MoveResult {
  if (state.status !== 'playing') return { ok: false, reason: 'finished' };
  const pileSize = state.piles[pileIndex];

  if (!Number.isInteger(pileIndex) || pileSize === undefined) {
    return { ok: false, reason: 'noSuchPile' };
  }

  if (!Number.isInteger(count) || count < 1) return { ok: false, reason: 'tooFew' };
  if (count > pileSize) return { ok: false, reason: 'tooMany' };

  const piles = state.piles.map((size, index) => (index === pileIndex ? size - count : size));
  const history = [...state.history, { count, pileIndex, player: state.turn }];
  const tookTheLast = piles.every((size) => size === 0);

  if (!tookTheLast) {
    return {
      ok: true,
      state: { ...state, history, piles, turn: opponentOf(state.turn) },
    };
  }

  const winner = state.misere ? opponentOf(state.turn) : state.turn;

  return { ok: true, state: { ...state, history, piles, status: 'won', winner } };
}

/** How many objects have been taken from one pile so far. */
export const takenFrom = (state: NimState, pileIndex: number) =>
  state.history
    .filter((move) => move.pileIndex === pileIndex)
    .reduce((total, move) => total + move.count, 0);

export const objectsTakenBy = (state: NimState, player: Player) =>
  state.history
    .filter((move) => move.player === player)
    .reduce((total, move) => total + move.count, 0);

/**
 * How often the computer plays a random take instead of the winning one. Nim is solved, so without
 * the odd slip nobody could win the classic piles, where the player who moves first is lost.
 */
const SLIP_CHANCE: Readonly<Record<Difficulty, number>> = { easy: 0.7, hard: 0.12, medium: 0.35 };

/** The objects the computer takes, by the known winning strategy with a slip now and then. */
export function chooseCpuTake(
  state: NimState,
  difficulty: Difficulty,
  random: () => number = Math.random
): Pick<NimMove, 'count' | 'pileIndex'> | undefined {
  const takes = state.piles.flatMap((size, pileIndex) =>
    Array.from({ length: size }, (_, index) => ({ count: index + 1, pileIndex }))
  );

  const winningTake = takes.find((take) =>
    isLostForNextPlayer(
      state.piles.map((size, index) => (index === take.pileIndex ? size - take.count : size)),
      state.misere
    )
  );

  if (winningTake && random() >= SLIP_CHANCE[difficulty]) return winningTake;

  return takes[Math.floor(random() * takes.length)];
}

/** Whether the player who has to move from these piles loses against perfect play. */
function isLostForNextPlayer(piles: readonly number[], misere: boolean): boolean {
  const hasLargePile = piles.some((size) => size > 1);
  if (misere && !hasLargePile) return piles.filter((size) => size === 1).length % 2 === 1;

  return piles.reduce((combined, size) => combined ^ size, 0) === 0;
}
