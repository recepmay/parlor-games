import type { Difficulty } from '@/types/game';

import { opponentOf, type Player } from '@/libraries/utilities/game/two-player';

export const SIZE = 13;
const WIN_LENGTH = 5;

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

/** How far from a stone a point can be and still be worth a look. */
const CANDIDATE_DISTANCE = 2;

/** What a line of one, two, three or four stones is worth once this point is filled, by its open ends. */
const LINE_VALUES: readonly (readonly [number, number, number])[] = [
  [0, 1, 4],
  [0, 10, 60],
  [0, 100, 1500],
  [0, 1800, 20_000],
];

const FIVE_VALUE = 200_000;

/** Making an own line counts a little more than stopping the same line of the opponent. */
const ATTACK_WEIGHT = 1.1;

/** How many of the best points the computer picks from, and how often it does not simply take the best. */
const CARELESSNESS: Readonly<Record<Difficulty, { chance: number; choices: number }>> = {
  easy: { chance: 0.55, choices: 8 },
  hard: { chance: 0, choices: 1 },
  medium: { chance: 0.2, choices: 3 },
};

/** The point where the computer places its stone. */
export function chooseCpuPoint(
  state: GameState,
  difficulty: Difficulty,
  random: () => number = Math.random
): number | undefined {
  const middle = Math.floor((SIZE * SIZE) / 2);
  if (state.moveCount === 0) return middle;
  const opponent = opponentOf(state.turn);

  const ranked = state.board
    .flatMap((cell, index) => (cell === 0 && isNearStone(state.board, index) ? [index] : []))
    .map((index) => ({
      index,
      value:
        pointValue(state.board, index, state.turn) * ATTACK_WEIGHT +
        pointValue(state.board, index, opponent) +
        random() * 0.5,
    }))
    .sort((first, second) => second.value - first.value);

  const { chance, choices } = CARELESSNESS[difficulty];

  if (random() < chance) {
    return ranked[Math.floor(random() * Math.min(choices, ranked.length))]?.index;
  }

  return ranked[0]?.index;
}

function isNearStone(board: readonly Cell[], index: number): boolean {
  const row = Math.floor(index / SIZE);
  const column = index % SIZE;

  for (let rowStep = -CANDIDATE_DISTANCE; rowStep <= CANDIDATE_DISTANCE; rowStep += 1) {
    for (let columnStep = -CANDIDATE_DISTANCE; columnStep <= CANDIDATE_DISTANCE; columnStep += 1) {
      const nearRow = row + rowStep;
      const nearColumn = column + columnStep;
      if (isInside(nearRow, nearColumn) && board[nearRow * SIZE + nearColumn] !== 0) return true;
    }
  }

  return false;
}

/** What a stone of this player on this empty point would be worth, over the four directions. */
function pointValue(board: readonly Cell[], index: number, player: Player): number {
  const row = Math.floor(index / SIZE);
  const column = index % SIZE;

  return DIRECTIONS.reduce((total, direction) => {
    let length = 1;
    let openEnds = 0;

    for (const sign of [1, -1]) {
      let nextRow = row + direction.rows * sign;
      let nextColumn = column + direction.columns * sign;

      while (isInside(nextRow, nextColumn) && board[nextRow * SIZE + nextColumn] === player) {
        length += 1;
        nextRow += direction.rows * sign;
        nextColumn += direction.columns * sign;
      }

      if (isInside(nextRow, nextColumn) && board[nextRow * SIZE + nextColumn] === 0) openEnds += 1;
    }

    if (length >= WIN_LENGTH) return total + FIVE_VALUE;

    return total + (LINE_VALUES[length - 1]?.[openEnds] ?? 0);
  }, 0);
}
