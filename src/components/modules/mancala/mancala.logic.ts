import type { Difficulty } from '@/types/game';

import { chooseTurnMove, type TurnGame } from '@/libraries/utilities/game/turn-search';
import { opponentOf, type Player } from '@/libraries/utilities/game/two-player';

export const PITS_PER_PLAYER = 6;
const STONES_PER_PIT = 4;

/**
 * The board is a ring of fourteen places that stones are sown around, counter-clockwise.
 * Player 1 owns places 0-5 and the store at 6; player 2 owns places 7-12 and the store at 13.
 */
export const FIRST_STORE = PITS_PER_PLAYER;
export const SECOND_STORE = PITS_PER_PLAYER * 2 + 1;
export const PLACE_COUNT = SECOND_STORE + 1;

export interface LastMove {
  /** Stones taken from the opposite pit, or zero when nothing was captured. */
  captured: number;
  /** True when the last stone fell in the mover's own store, which gives another turn. */
  extraTurn: boolean;
  pitNumber: number;
  player: Player;
}

export interface MancalaState {
  lastMove: LastMove | null;
  places: readonly number[];
  status: 'draw' | 'playing' | 'won';
  turn: Player;
  winner: null | Player;
}

export type MoveResult =
  { ok: false; reason: 'emptyPit' | 'finished' | 'notYourPit' } | { ok: true; state: MancalaState };

export const storeOf = (player: Player) => (player === 1 ? FIRST_STORE : SECOND_STORE);

export const firstPitOf = (player: Player) => (player === 1 ? 0 : FIRST_STORE + 1);

const ownsPlace = (player: Player, place: number) => {
  const first = firstPitOf(player);

  return place >= first && place < first + PITS_PER_PLAYER;
};

/** The pit across the board from this one. */
export const oppositeOf = (place: number) => PLACE_COUNT - 2 - place;

export function newGame(): MancalaState {
  const places = Array.from({ length: PLACE_COUNT }, (_, place) =>
    place === FIRST_STORE || place === SECOND_STORE ? 0 : STONES_PER_PIT
  );

  return { lastMove: null, places, status: 'playing', turn: 1, winner: null };
}

/** Which places the player may start sowing from. */
export function playablePits(state: MancalaState, player: Player = state.turn): number[] {
  if (state.status !== 'playing') return [];
  const first = firstPitOf(player);

  return Array.from({ length: PITS_PER_PLAYER }, (_, offset) => first + offset).filter(
    (place) => (state.places[place] ?? 0) > 0
  );
}

const sideTotal = (places: readonly number[], player: Player) => {
  const first = firstPitOf(player);

  return places.slice(first, first + PITS_PER_PLAYER).reduce((total, stones) => total + stones, 0);
};

/** Sows the stones from a pit. The state that was passed in is never changed. */
export function sow(state: MancalaState, place: number): MoveResult {
  if (state.status !== 'playing') return { ok: false, reason: 'finished' };

  if (!Number.isInteger(place) || !ownsPlace(state.turn, place)) {
    return { ok: false, reason: 'notYourPit' };
  }

  const stones = state.places[place] ?? 0;
  if (stones === 0) return { ok: false, reason: 'emptyPit' };

  const mover = state.turn;
  const skippedStore = storeOf(opponentOf(mover));
  const places = [...state.places];
  places[place] = 0;
  let position = place;

  for (let remaining = stones; remaining > 0; remaining--) {
    position = (position + 1) % PLACE_COUNT;
    if (position === skippedStore) position = (position + 1) % PLACE_COUNT;
    places[position] = (places[position] ?? 0) + 1;
  }

  const extraTurn = position === storeOf(mover);
  let captured = 0;

  const landedInEmptyOwnPit =
    ownsPlace(mover, position) && places[position] === 1 && (places[oppositeOf(position)] ?? 0) > 0;

  if (landedInEmptyOwnPit) {
    captured = places[oppositeOf(position)] ?? 0;
    places[storeOf(mover)] = (places[storeOf(mover)] ?? 0) + captured + 1;
    places[oppositeOf(position)] = 0;
    places[position] = 0;
  }

  const lastMove: LastMove = {
    captured,
    extraTurn,
    pitNumber: place - firstPitOf(mover) + 1,
    player: mover,
  };

  const sideIsEmpty = sideTotal(places, 1) === 0 || sideTotal(places, 2) === 0;

  if (sideIsEmpty) {
    for (const player of [1, 2] as const) {
      const first = firstPitOf(player);

      for (let pit = first; pit < first + PITS_PER_PLAYER; pit++) {
        places[storeOf(player)] = (places[storeOf(player)] ?? 0) + (places[pit] ?? 0);
        places[pit] = 0;
      }
    }

    const first = places[FIRST_STORE] ?? 0;
    const second = places[SECOND_STORE] ?? 0;
    const winner: null | Player = first === second ? null : first > second ? 1 : 2;

    return {
      ok: true,
      state: { lastMove, places, status: winner === null ? 'draw' : 'won', turn: mover, winner },
    };
  }

  return {
    ok: true,
    state: {
      lastMove,
      places,
      status: 'playing',
      turn: extraTurn ? mover : opponentOf(mover),
      winner: null,
    },
  };
}

const WIN_VALUE = 1000;

/** Stones in a store are safe. Stones still in the pits only count a little. */
const STORE_VALUE = 10;

const TURN_GAME: TurnGame<MancalaState, number> = {
  listMoves: (state) => playablePits(state),
  play: (state, place) => {
    const sown = sow(state, place);

    return sown.ok ? sown.state : state;
  },
  score: (state, player) => {
    if (state.winner !== null) return state.winner === player ? WIN_VALUE : -WIN_VALUE;
    const opponent = opponentOf(player);
    const storeLead = (state.places[storeOf(player)] ?? 0) - (state.places[storeOf(opponent)] ?? 0);
    const sideLead = sideTotal(state.places, player) - sideTotal(state.places, opponent);

    return storeLead * STORE_VALUE + sideLead;
  },
  turnOf: (state) => state.turn,
};

/** The pit the computer sows from. It is asked again when it gets another turn. */
export const chooseCpuPit = (
  state: MancalaState,
  difficulty: Difficulty,
  random?: () => number
): number | undefined => chooseTurnMove(TURN_GAME, state, difficulty, random);
