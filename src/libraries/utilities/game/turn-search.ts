import type { Difficulty } from '@/types/game';

import type { Player } from './two-player';

export interface SearchLimits {
  /** How many moves to look ahead. */
  depth: number;
  /** The chance, from 0 to 1, of playing any legal move instead of the best one found. */
  mistakeChance: number;
  /** Stops looking after this many positions, so a turn never takes noticeably long. */
  positionLimit: number;
}

/** The rules of a turn game, in the form the computer player needs to look ahead. */
export interface TurnGame<State, Move> {
  /** The moves the player to move may make. Empty when the game is over. */
  listMoves: (state: State) => readonly Move[];
  /** Plays one of those moves and returns the new position. */
  play: (state: State, move: Move) => State;
  /** How good the position is for a player, whoever is to move. Higher is better, zero is level. */
  score: (state: State, player: Player) => number;
  turnOf: (state: State) => Player;
}

const SEARCH_LIMITS: Readonly<Record<Difficulty, SearchLimits>> = {
  easy: { depth: 1, mistakeChance: 0.35, positionLimit: 500 },
  hard: { depth: 7, mistakeChance: 0, positionLimit: 4000 },
  medium: { depth: 3, mistakeChance: 0.1, positionLimit: 2500 },
};

/** Thrown inside a search that ran out of positions, and caught by the search that started it. */
class SearchStopped extends Error {}

/**
 * Picks a move for the computer by looking ahead (minimax with alpha-beta cut-offs). It looks one
 * move further each time until it reaches the depth or the position limit, and plays the best move
 * of the last look it finished. A player who gets another turn is handled: only `turnOf` decides
 * whose choice a position is.
 */
export function chooseTurnMove<State, Move>(
  game: TurnGame<State, Move>,
  state: State,
  difficulty: Difficulty,
  random: () => number = Math.random
): Move | undefined {
  const moves = [...game.listMoves(state)];
  if (moves.length <= 1) return moves[0];
  const { depth, mistakeChance, positionLimit } = SEARCH_LIMITS[difficulty];
  if (random() < mistakeChance) return moves[Math.floor(random() * moves.length)];

  const player = game.turnOf(state);
  let positionsLeft = positionLimit;

  const valueOf = (
    position: State,
    movesAhead: number,
    lowest: number,
    highest: number
  ): number => {
    positionsLeft -= 1;
    if (positionsLeft < 0) throw new SearchStopped();
    const replies = movesAhead > 0 ? game.listMoves(position) : [];
    if (replies.length === 0) return game.score(position, player);
    const isOwnTurn = game.turnOf(position) === player;
    let best = isOwnTurn ? -Infinity : Infinity;
    let floor = lowest;
    let ceiling = highest;

    for (const reply of replies) {
      const value = valueOf(game.play(position, reply), movesAhead - 1, floor, ceiling);

      if (isOwnTurn) {
        best = Math.max(best, value);
        floor = Math.max(floor, best);
      } else {
        best = Math.min(best, value);
        ceiling = Math.min(ceiling, best);
      }

      // The other player already has something better, so this position will never be reached.
      if (floor >= ceiling) break;
    }

    return best;
  };

  // Shuffled first, so that equally good moves are not always played in the same order.
  let ranked = moves
    .map((move) => ({ move, order: random() }))
    .sort((first, second) => first.order - second.order)
    .map(({ move }) => ({ move, value: 0 }));

  for (let movesAhead = 0; movesAhead < depth; movesAhead += 1) {
    try {
      ranked = ranked
        .map(({ move }) => ({
          move,
          value: valueOf(game.play(state, move), movesAhead, -Infinity, Infinity),
        }))
        .sort((first, second) => second.value - first.value);
    } catch (error) {
      if (error instanceof SearchStopped) break;
      throw error;
    }
  }

  return ranked[0]?.move;
}
