import type { Difficulty } from '@/types/game';

import { pick } from '@/libraries/utilities/game/random';
import { opponentOf } from '@/libraries/utilities/game/two-player';

export const SIZE = 8;

/** Flat board, index = row * SIZE + column. 0 = empty, 1 = black (moves first), 2 = white. */
export type Board = readonly Disc[];
export type Disc = 0 | 1 | 2;
export type Player = 1 | 2;

const DIRECTIONS: readonly (readonly [number, number])[] = [
  [-1, -1],
  [-1, 0],
  [-1, 1],
  [0, -1],
  [0, 1],
  [1, -1],
  [1, 0],
  [1, 1],
];

/** Corners are worth the most, the squares next to a corner the least. Used by the hard CPU. */
const POSITION_WEIGHTS: readonly number[] = [
  100, -20, 10, 5, 5, 10, -20, 100, -20, -50, -2, -2, -2, -2, -50, -20, 10, -2, 1, 1, 1, 1, -2, 10,
  5, -2, 1, 0, 0, 1, -2, 5, 5, -2, 1, 0, 0, 1, -2, 5, 10, -2, 1, 1, 1, 1, -2, 10, -20, -50, -2, -2,
  -2, -2, -50, -20, 100, -20, 10, 5, 5, 10, -20, 100,
];

const HARD_SEARCH_DEPTH = 3;

export interface Counts {
  black: number;
  white: number;
}

export interface TurnAfterMove {
  /** The player who had to pass, if the other one moves again. */
  passed: null | Player;
  /** Who moves next, or null when neither player can move and the game is over. */
  turn: null | Player;
}

/** Apply a legal move. Throws on an illegal one, so callers must check first. */
export function applyMove(board: Board, index: number, player: Player): Board {
  const flipped = flipsFor(board, index, player);
  if (flipped.length === 0) throw new Error(`Square ${index} is not a legal move`);
  const next = [...board];
  next[index] = player;
  flipped.forEach((flippedIndex) => {
    next[flippedIndex] = player;
  });

  return next;
}

export function chooseCpuMove(board: Board, player: Player, difficulty: Difficulty): number {
  const moves = legalMoves(board, player);
  if (moves.length === 0) throw new Error('The CPU has no legal move');
  if (difficulty === 'easy') return pick(moves);

  if (difficulty === 'medium') {
    const bestFlips = Math.max(...moves.map((move) => flipsFor(board, move, player).length));

    return pick(moves.filter((move) => flipsFor(board, move, player).length === bestFlips));
  }

  let bestScore = -Infinity;
  let bestMoves: number[] = [];

  for (const move of moves) {
    const score = search(
      applyMove(board, move, player),
      opponentOf(player),
      HARD_SEARCH_DEPTH - 1,
      -Infinity,
      Infinity,
      player
    );

    if (score > bestScore) {
      bestScore = score;
      bestMoves = [move];
    } else if (score === bestScore) bestMoves.push(move);
  }

  return pick(bestMoves);
}

export function countDiscs(board: Board): Counts {
  return {
    black: board.filter((disc) => disc === 1).length,
    white: board.filter((disc) => disc === 2).length,
  };
}

export function emptyBoard(): Board {
  const board: Disc[] = Array<Disc>(SIZE * SIZE).fill(0);
  const middle = SIZE / 2;
  board[(middle - 1) * SIZE + middle - 1] = 2;
  board[(middle - 1) * SIZE + middle] = 1;
  board[middle * SIZE + middle - 1] = 1;
  board[middle * SIZE + middle] = 2;

  return board;
}

/** Indexes of the opponent discs a move at `index` would flip, in every direction. */
export function flipsFor(board: Board, index: number, player: Player): number[] {
  if (board[index] !== 0) return [];
  const row = Math.floor(index / SIZE);
  const column = index % SIZE;
  const flipped: number[] = [];

  for (const [rowStep, columnStep] of DIRECTIONS) {
    const line: number[] = [];
    let currentRow = row + rowStep;
    let currentColumn = column + columnStep;

    while (inside(currentRow, currentColumn)) {
      const cellIndex = currentRow * SIZE + currentColumn;
      const disc = board[cellIndex];

      if (disc === opponentOf(player)) {
        line.push(cellIndex);
      } else {
        if (disc === player) flipped.push(...line);
        break;
      }

      currentRow += rowStep;
      currentColumn += columnStep;
    }
  }

  return flipped;
}

export function legalMoves(board: Board, player: Player): number[] {
  const moves: number[] = [];

  for (let index = 0; index < board.length; index++) {
    if (flipsFor(board, index, player).length > 0) moves.push(index);
  }

  return moves;
}

/**
 * Decide who plays after `mover` has moved. The opponent normally goes next. If they cannot
 * move they pass and the mover goes again. If nobody can move the game is over.
 */
export function nextTurn(board: Board, mover: Player): TurnAfterMove {
  const opponent = opponentOf(mover);
  if (legalMoves(board, opponent).length > 0) return { passed: null, turn: opponent };
  if (legalMoves(board, mover).length > 0) return { passed: opponent, turn: mover };

  return { passed: null, turn: null };
}

/** Positive when `forPlayer` is doing better. Corners and mobility matter more than raw disc count. */
function evaluate(board: Board, forPlayer: Player): number {
  const opponent = opponentOf(forPlayer);
  let positional = 0;
  board.forEach((disc, index) => {
    if (disc === forPlayer) positional += POSITION_WEIGHTS[index] as number;
    else if (disc === opponent) positional -= POSITION_WEIGHTS[index] as number;
  });
  const mobility = legalMoves(board, forPlayer).length - legalMoves(board, opponent).length;

  return positional + mobility * 3;
}

function inside(row: number, column: number): boolean {
  return row >= 0 && row < SIZE && column >= 0 && column < SIZE;
}

/** Alpha-beta search from `forPlayer`'s point of view. `toMove` is whoever plays at this node. */
function search(
  board: Board,
  toMove: Player,
  depth: number,
  alpha: number,
  beta: number,
  forPlayer: Player
): number {
  const moves = legalMoves(board, toMove);
  if (depth === 0) return evaluate(board, forPlayer);

  if (moves.length === 0) {
    const opponentMoves = legalMoves(board, opponentOf(toMove));

    if (opponentMoves.length === 0) {
      const counts = countDiscs(board);
      const margin = forPlayer === 1 ? counts.black - counts.white : counts.white - counts.black;

      return margin * 1000;
    }

    return search(board, opponentOf(toMove), depth - 1, alpha, beta, forPlayer);
  }

  const maximizing = toMove === forPlayer;
  let best = maximizing ? -Infinity : Infinity;

  for (const move of moves) {
    const score = search(
      applyMove(board, move, toMove),
      opponentOf(toMove),
      depth - 1,
      alpha,
      beta,
      forPlayer
    );

    if (maximizing) {
      best = Math.max(best, score);
      alpha = Math.max(alpha, best);
    } else {
      best = Math.min(best, score);
      beta = Math.min(beta, best);
    }

    if (beta <= alpha) break;
  }

  return best;
}
