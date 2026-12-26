import type { Difficulty } from '@/types/game';

import { chance, pick } from '@/libraries/utilities/game/random';
import { opponentOf } from '@/libraries/utilities/game/two-player';

export const COLS = 7;
export const ROWS = 6;

/** Flat board, index = row * COLS + col, row 0 is the TOP row. */
export type Board = readonly Disc[];

/** 0 = empty, 1 = first player (you), 2 = second player (CPU / player 2). */
export type Disc = 0 | 1 | 2;
export type Player = 1 | 2;

export const emptyBoard = (): Board => Array<Disc>(COLS * ROWS).fill(0);

/** Every set of four consecutive cells in a straight line (69 on a 7×6 board). */
export const WINDOWS: readonly (readonly number[])[] = (() => {
  const windows: number[][] = [];

  const directions = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ] as const;

  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      for (const [rowStep, columnStep] of directions) {
        const endRow = row + 3 * rowStep;
        const endCol = col + 3 * columnStep;
        if (endRow < 0 || endRow >= ROWS || endCol < 0 || endCol >= COLS) continue;
        windows.push(
          [0, 1, 2, 3].map((index) => (row + index * rowStep) * COLS + col + index * columnStep)
        );
      }
    }
  }

  return windows;
})();

export function drop(board: Board, col: number, player: Player): Board {
  const row = landingRow(board, col);
  if (row < 0) throw new Error(`Column ${col} is full`);

  return board.map((disc, index) => (index === row * COLS + col ? player : disc));
}

export function findWin(board: Board): null | { line: readonly number[]; player: Player } {
  for (const line of WINDOWS) {
    const first = board[line[0] as number];
    if (first && line.every((index) => board[index] === first)) return { line, player: first };
  }

  return null;
}

/** The row a disc would land in when dropped in `col`, or −1 if the column is full. */
export function landingRow(board: Board, col: number): number {
  for (let row = ROWS - 1; row >= 0; row--) {
    if (board[row * COLS + col] === 0) return row;
  }

  return -1;
}

function legalColumns(board: Board): number[] {
  return Array.from({ length: COLS }, (_, col) => col).filter((col) => landingRow(board, col) >= 0);
}

export const isDraw = (board: Board) => !findWin(board) && legalColumns(board).length === 0;

/** Heuristic score for `me`: open threes and twos in any window, plus a centre-column bonus. */
function evaluate(board: Board, evaluatingPlayer: Player): number {
  const foe = opponentOf(evaluatingPlayer);
  let total = 0;

  for (let row = 0; row < ROWS; row++) {
    if (board[row * COLS + 3] === evaluatingPlayer) total += 3;
  }

  for (const line of WINDOWS) {
    let mine = 0;
    let theirs = 0;

    for (const index of line) {
      if (board[index] === evaluatingPlayer) mine++;
      else if (board[index] === foe) theirs++;
    }

    if (mine && theirs) continue;
    if (mine === 3) total += 6;
    else if (mine === 2) total += 2;
    if (theirs === 3) total -= 8;
    else if (theirs === 2) total -= 2;
  }

  return total;
}

const CENTER_OUT = [3, 2, 4, 1, 5, 0, 6];
const WIN_SCORE = 1_000_000;

/** Columns that tie for the best minimax value at the given search depth. */
export function bestColumns(board: Board, evaluatingPlayer: Player, depth: number): number[] {
  const moves = CENTER_OUT.filter((col) => landingRow(board, col) >= 0);

  const scored = moves.map((col) => ({
    col,
    value: search(
      drop(board, col, evaluatingPlayer),
      depth - 1,
      -Infinity,
      Infinity,
      opponentOf(evaluatingPlayer),
      evaluatingPlayer
    ),
  }));

  const top = Math.max(...scored.map((entry) => entry.value));

  return scored.filter((entry) => entry.value === top).map((entry) => entry.col);
}

function search(
  board: Board,
  depth: number,
  alpha: number,
  beta: number,
  turn: Player,
  evaluatingPlayer: Player
): number {
  const win = findWin(board);
  if (win) return win.player === evaluatingPlayer ? WIN_SCORE + depth : -WIN_SCORE - depth; // sooner wins, later losses
  const moves = CENTER_OUT.filter((col) => landingRow(board, col) >= 0);
  if (moves.length === 0) return 0;
  if (depth === 0) return evaluate(board, evaluatingPlayer);

  if (turn === evaluatingPlayer) {
    let best = -Infinity;

    for (const col of moves) {
      best = Math.max(
        best,
        search(drop(board, col, turn), depth - 1, alpha, beta, opponentOf(turn), evaluatingPlayer)
      );
      alpha = Math.max(alpha, best);
      if (alpha >= beta) break;
    }

    return best;
  }

  let best = Infinity;

  for (const col of moves) {
    best = Math.min(
      best,
      search(drop(board, col, turn), depth - 1, alpha, beta, opponentOf(turn), evaluatingPlayer)
    );
    beta = Math.min(beta, best);
    if (alpha >= beta) break;
  }

  return best;
}

const DEPTH: Record<Difficulty, number> = { easy: 2, hard: 7, medium: 4 };
const BLUNDER_CHANCE: Record<Difficulty, number> = { easy: 0.35, hard: 0, medium: 0.08 };

/** What one online move looks like on the wire: the column a disc was dropped in. */
export interface ColumnMove {
  column: number;
}

export function chooseColumn(
  board: Board,
  evaluatingPlayer: Player,
  difficulty: Difficulty
): number {
  if (chance(BLUNDER_CHANCE[difficulty])) return pick(legalColumns(board));

  return pick(bestColumns(board, evaluatingPlayer, DEPTH[difficulty]));
}

/** A move from another device is not trusted: it must name a column that exists. */
export function parseColumnMove(payload: unknown): ColumnMove | null {
  if (typeof payload !== 'object' || payload === null) return null;
  const { column } = payload as { column?: unknown };

  return typeof column === 'number' && Number.isInteger(column) && column >= 0 && column < COLS
    ? { column }
    : null;
}
