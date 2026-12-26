import type { Difficulty } from '@/types/game';

import { opponentOf, type Player } from '@/libraries/utilities/game/two-player';

export type BoardSize = 'large' | 'medium' | 'small';

/** How many cells wide and high each size of board is. */
export const BOARD_CELLS: Record<BoardSize, number> = { large: 9, medium: 7, small: 5 };

export interface Cell {
  column: number;
  row: number;
}

export interface TrapState {
  /** Cells that can no longer be entered: every cell a token has stood on. */
  blocked: readonly boolean[];
  current: Player;
  moves: number;
  positions: Readonly<Record<Player, Cell>>;
  size: number;
  status: 'finished' | 'playing';
  /** The player who trapped the other one. */
  winner: null | Player;
}

/** A token moves one cell in any of the eight directions. */
const STEPS: readonly Cell[] = [
  { column: -1, row: -1 },
  { column: 0, row: -1 },
  { column: 1, row: -1 },
  { column: -1, row: 0 },
  { column: 1, row: 0 },
  { column: -1, row: 1 },
  { column: 0, row: 1 },
  { column: 1, row: 1 },
];

const WIN_SCORE = 1000;
const SEARCH_DEPTH: Record<Difficulty, number> = { easy: 1, hard: 5, medium: 3 };

export const indexOfCell = (size: number, cell: Cell): number => cell.row * size + cell.column;

/** The best move for the current player. A deeper search plays better. */
export function chooseMove(
  state: TrapState,
  difficulty: Difficulty,
  random: () => number
): Cell | null {
  const moves = legalMoves(state, state.current);
  if (moves.length === 0) return null;

  // Easy sometimes plays a random move, so that it can be beaten.
  if (difficulty === 'easy' && random() < 0.35) {
    return moves[Math.floor(random() * moves.length)] as Cell;
  }

  const player = state.current;
  let best: Cell[] = [];
  let bestScore = -Infinity;

  for (const candidate of moves) {
    const score = search(
      move(state, candidate),
      SEARCH_DEPTH[difficulty] - 1,
      -Infinity,
      Infinity,
      player
    );

    if (score > bestScore) {
      bestScore = score;
      best = [candidate];
    } else if (score === bestScore) {
      best.push(candidate);
    }
  }

  return best[Math.floor(random() * best.length)] as Cell;
}

/** A new game. Player 1 starts in the top left corner and player 2 in the bottom right corner. */
export function createGame(boardSize: BoardSize): TrapState {
  const size = BOARD_CELLS[boardSize];

  const positions = {
    1: { column: 0, row: 0 },
    2: { column: size - 1, row: size - 1 },
  };

  const blocked = Array<boolean>(size * size).fill(false);
  blocked[indexOfCell(size, positions[1])] = true;
  blocked[indexOfCell(size, positions[2])] = true;

  return { blocked, current: 1, moves: 0, positions, size, status: 'playing', winner: null };
}

/** How good a position is for a player: the freedom they have, minus the freedom of the other player. */
export function evaluate(state: TrapState, player: Player): number {
  if (state.status === 'finished') return state.winner === player ? WIN_SCORE : -WIN_SCORE;

  return legalMoves(state, player).length - legalMoves(state, opponentOf(player)).length;
}

export function isLegalMove(state: TrapState, cell: Cell): boolean {
  return legalMoves(state, state.current).some(
    (move) => move.column === cell.column && move.row === cell.row
  );
}

/** The cells a player could move to now, if it were their turn. */
export function legalMoves(state: TrapState, player: Player): Cell[] {
  const from = state.positions[player];

  return STEPS.map((step) => ({
    column: from.column + step.column,
    row: from.row + step.row,
  })).filter(
    (cell) =>
      cell.column >= 0 &&
      cell.row >= 0 &&
      cell.column < state.size &&
      cell.row < state.size &&
      !state.blocked[indexOfCell(state.size, cell)]
  );
}

/**
 * Moves the current player's token. The cell it leaves stays blocked. If the other player has
 * nowhere to go afterwards, they are trapped and the game is won. Illegal moves change nothing.
 */
export function move(state: TrapState, cell: Cell): TrapState {
  if (state.status !== 'playing' || !isLegalMove(state, cell)) return state;
  const blocked = [...state.blocked];
  blocked[indexOfCell(state.size, cell)] = true;

  const next: TrapState = {
    ...state,
    blocked,
    current: opponentOf(state.current),
    moves: state.moves + 1,
    positions: { ...state.positions, [state.current]: cell },
  };

  if (legalMoves(next, next.current).length > 0) return next;

  return { ...next, status: 'finished', winner: state.current };
}

function search(
  state: TrapState,
  depth: number,
  alpha: number,
  beta: number,
  perspective: Player
): number {
  if (state.status === 'finished') {
    // A quicker win is better than a slower one.
    return evaluate(state, perspective) + (state.winner === perspective ? depth : -depth);
  }

  if (depth <= 0) return evaluate(state, perspective);
  const isMaximising = state.current === perspective;
  let best = isMaximising ? -Infinity : Infinity;
  let low = alpha;
  let high = beta;

  for (const candidate of legalMoves(state, state.current)) {
    const score = search(move(state, candidate), depth - 1, low, high, perspective);

    if (isMaximising) {
      best = Math.max(best, score);
      low = Math.max(low, best);
    } else {
      best = Math.min(best, score);
      high = Math.min(high, best);
    }

    if (high <= low) break;
  }

  return best;
}
