import type { Difficulty } from '@/types/game';

import { chance, pick } from '@/libraries/utilities/game/random';

export type Board = readonly Cell[];
export type Cell = Mark | null;
export type Mark = 'O' | 'X';

const LINES: readonly (readonly [number, number, number])[] = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

export const emptyBoard = (): Board => Array<Cell>(9).fill(null);

export function getWinner(board: Board): null | { line: readonly number[]; mark: Mark } {
  for (const line of LINES) {
    const [firstCell, secondCell, thirdCell] = line;
    const mark = board[firstCell];
    if (mark && mark === board[secondCell] && mark === board[thirdCell]) return { line, mark };
  }

  return null;
}

export const isFull = (board: Board) => board.every((cell) => cell !== null);

export function legalMoves(board: Board): number[] {
  return board.flatMap((cell, index) => (cell === null ? [index] : []));
}

export const otherMark = (mark: Mark): Mark => (mark === 'X' ? 'O' : 'X');

/** All moves that are optimal for `me`. */
export function bestMoves(board: Board, evaluatingPlayer: Mark): number[] {
  const scored = legalMoves(board).map((move) => ({
    move,
    value: score(
      place(board, move, evaluatingPlayer),
      otherMark(evaluatingPlayer),
      evaluatingPlayer,
      1
    ),
  }));

  const top = Math.max(...scored.map((entry) => entry.value));

  return scored.filter((entry) => entry.value === top).map((entry) => entry.move);
}

function place(board: Board, index: number, mark: Mark): Board {
  return board.map((cell, cellIndex) => (cellIndex === index ? mark : cell));
}

/** Full-depth minimax from `me`'s point of view. +1 win, 0 draw, −1 loss; faster wins score higher. */
function score(board: Board, turn: Mark, evaluatingPlayer: Mark, depth: number): number {
  const winner = getWinner(board);
  if (winner) return winner.mark === evaluatingPlayer ? 10 - depth : depth - 10;
  if (isFull(board)) return 0;

  const results = legalMoves(board).map((move) =>
    score(place(board, move, turn), otherMark(turn), evaluatingPlayer, depth + 1)
  );

  return turn === evaluatingPlayer ? Math.max(...results) : Math.min(...results);
}

const PERFECT_CHANCE: Record<Difficulty, number> = { easy: 0.25, hard: 1, medium: 0.7 };

/** What one online message looks like on the wire: a cell that was marked, or the next round starting. */
export type OnlineMessage = { cell: number; kind: 'mark' } | { kind: 'next'; round: number };

export function chooseCpuMove(board: Board, cpu: Mark, difficulty: Difficulty): number {
  const moves = legalMoves(board);
  if (chance(PERFECT_CHANCE[difficulty])) return pick(bestMoves(board, cpu));

  return pick(moves);
}

/** A message from another device is not trusted: it must be one of the two shapes, with sensible numbers. */
export function parseOnlineMessage(payload: unknown): null | OnlineMessage {
  if (typeof payload !== 'object' || payload === null) return null;
  const { cell, kind, round } = payload as { cell?: unknown; kind?: unknown; round?: unknown };

  if (
    kind === 'mark' &&
    typeof cell === 'number' &&
    Number.isInteger(cell) &&
    cell >= 0 &&
    cell < 9
  ) {
    return { cell, kind };
  }

  if (kind === 'next' && typeof round === 'number' && Number.isInteger(round) && round > 0) {
    return { kind, round };
  }

  return null;
}
