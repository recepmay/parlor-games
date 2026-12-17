import { opponentOf, type Player } from '@/libraries/utilities/two-player';

export const SIZE = 13;
export const WIN_LENGTH = 5;

export type Cell = 0 | Player;

export interface GameState {
  board: readonly Cell[];
  lastMove: null | number;
  /** The stones of the winning line, or empty. */
  line: readonly number[];
  moveCount: number;
  status: 'draw' | 'playing' | 'won';
  turn: Player;
  winner: null | Player;
}

export type MoveResult =
  { ok: false; reason: 'finished' | 'occupied' | 'outside' } | { ok: true; state: GameState };

/** The four directions a line can run in, each as a step in rows and columns. Both ways along each are checked. */
const DIRECTIONS = [
  { columns: 1, rows: 0 },
  { columns: 0, rows: 1 },
  { columns: 1, rows: 1 },
  { columns: -1, rows: 1 },
] as const;

export function newGame(): GameState {
  return {
    board: Array<Cell>(SIZE * SIZE).fill(0),
    lastMove: null,
    line: [],
    moveCount: 0,
    status: 'playing',
    turn: 1,
    winner: null,
  };
}

const isInside = (row: number, column: number) =>
  row >= 0 && row < SIZE && column >= 0 && column < SIZE;

/** The stones in an unbroken line through `index` of the player who owns it, if there are at least five. */
export function findLine(board: readonly Cell[], index: number): number[] {
  const player = board[index];
  if (!player) return [];
  const row = Math.floor(index / SIZE);
  const column = index % SIZE;
  for (const direction of DIRECTIONS) {
    const line = [index];
    for (const sign of [1, -1]) {
      let nextRow = row + direction.rows * sign;
      let nextColumn = column + direction.columns * sign;
      while (isInside(nextRow, nextColumn) && board[nextRow * SIZE + nextColumn] === player) {
        line.push(nextRow * SIZE + nextColumn);
        nextRow += direction.rows * sign;
        nextColumn += direction.columns * sign;
      }
    }
    if (line.length >= WIN_LENGTH) return line.sort((first, second) => first - second);
  }
  return [];
}

/** Places a stone for the player whose turn it is. The state that was passed in is never changed. */
export function placeStone(state: GameState, index: number): MoveResult {
  if (state.status !== 'playing') return { ok: false, reason: 'finished' };
  if (!Number.isInteger(index) || index < 0 || index >= SIZE * SIZE) {
    return { ok: false, reason: 'outside' };
  }
  if (state.board[index] !== 0) return { ok: false, reason: 'occupied' };
  const board = state.board.map((cell, position) => (position === index ? state.turn : cell));
  const line = findLine(board, index);
  const moveCount = state.moveCount + 1;
  const base = { board, lastMove: index, moveCount };
  if (line.length > 0) {
    return {
      ok: true,
      state: { ...base, line, status: 'won', turn: state.turn, winner: state.turn },
    };
  }
  if (moveCount === SIZE * SIZE) {
    return {
      ok: true,
      state: { ...base, line: [], status: 'draw', turn: state.turn, winner: null },
    };
  }
  return {
    ok: true,
    state: { ...base, line: [], status: 'playing', turn: opponentOf(state.turn), winner: null },
  };
}

export const countStones = (state: GameState, player: Player) =>
  state.board.filter((cell) => cell === player).length;
