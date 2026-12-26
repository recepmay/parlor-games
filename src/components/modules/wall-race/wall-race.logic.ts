import type { Difficulty } from '@/types/game';

import { chance, pick } from '@/libraries/utilities/game/random';

export const BOARD_SIZE = 9;
const WALLS_PER_PLAYER = 10;

/** Walls sit on the 8 × 8 crossings between cells. */
export const WALL_GRID = BOARD_SIZE - 1;

export interface Cell {
  column: number;
  row: number;
}

export type Move = { cell: Cell; type: 'move' } | { type: 'wall'; wall: Wall };

export type Player = 'cpu' | 'you';

/**
 * A wall covers two cells' worth of edge. A horizontal wall at (row, column) lies below row `row`
 * across columns `column` and `column + 1`. A vertical wall lies right of column `column`
 * across rows `row` and `row + 1`.
 */
export interface Wall {
  column: number;
  direction: WallDirection;
  row: number;
}

export type WallDirection = 'horizontal' | 'vertical';

export interface WallRaceState {
  pawns: Record<Player, Cell>;
  turn: Player;
  walls: readonly Wall[];
  wallsLeft: Record<Player, number>;
}

/** You start at the bottom centre and race to the top row. The CPU does the opposite. */
export const GOAL_ROW: Record<Player, number> = { cpu: BOARD_SIZE - 1, you: 0 };

export function initialState(): WallRaceState {
  const middle = Math.floor(BOARD_SIZE / 2);

  return {
    pawns: { cpu: { column: middle, row: 0 }, you: { column: middle, row: BOARD_SIZE - 1 } },
    turn: 'you',
    walls: [],
    wallsLeft: { cpu: WALLS_PER_PLAYER, you: WALLS_PER_PLAYER },
  };
}

/** Whether a wall stops a single orthogonal step between two adjacent cells. */
export function isStepBlocked(walls: readonly Wall[], from: Cell, to: Cell): boolean {
  if (from.row !== to.row) {
    const upperRow = Math.min(from.row, to.row);

    return walls.some(
      (wall) =>
        wall.direction === 'horizontal' &&
        wall.row === upperRow &&
        (wall.column === from.column || wall.column === from.column - 1)
    );
  }

  const leftColumn = Math.min(from.column, to.column);

  return walls.some(
    (wall) =>
      wall.direction === 'vertical' &&
      wall.column === leftColumn &&
      (wall.row === from.row || wall.row === from.row - 1)
  );
}

function inBoard(cell: Cell): boolean {
  return cell.row >= 0 && cell.row < BOARD_SIZE && cell.column >= 0 && cell.column < BOARD_SIZE;
}

function otherPlayer(player: Player): Player {
  return player === 'you' ? 'cpu' : 'you';
}

function sameCell(first: Cell, second: Cell): boolean {
  return first.row === second.row && first.column === second.column;
}

const STEPS: readonly Cell[] = [
  { column: 0, row: -1 },
  { column: 0, row: 1 },
  { column: -1, row: 0 },
  { column: 1, row: 0 },
];

/** Applies a move for the player whose turn it is. Assumes the move is legal. */
export function applyMove(state: WallRaceState, move: Move): WallRaceState {
  const player = state.turn;
  const next = otherPlayer(player);

  if (move.type === 'move') {
    return { ...state, pawns: { ...state.pawns, [player]: move.cell }, turn: next };
  }

  return {
    ...state,
    turn: next,
    walls: [...state.walls, move.wall],
    wallsLeft: { ...state.wallsLeft, [player]: state.wallsLeft[player] - 1 },
  };
}

/** A wall must fit on the board, not cross or overlap another, and leave both pawns a way out. */
export function canPlaceWall(state: WallRaceState, wall: Wall): boolean {
  if (wall.row < 0 || wall.row >= WALL_GRID || wall.column < 0 || wall.column >= WALL_GRID) {
    return false;
  }

  if (state.walls.some((placed) => wallsConflict(placed, wall))) return false;
  const walls = [...state.walls, wall];

  return (['cpu', 'you'] as const).every(
    (player) => shortestPath(walls, state.pawns[player], GOAL_ROW[player]) < Infinity
  );
}

/** Cells the pawn of `player` may move to: one step, or a jump over the opponent. */
export function legalMoves(state: WallRaceState, player: Player): Cell[] {
  const own = state.pawns[player];
  const opponent = state.pawns[otherPlayer(player)];
  const moves: Cell[] = [];

  for (const target of neighbours(state.walls, own)) {
    if (!sameCell(target, opponent)) {
      moves.push(target);
      continue;
    }

    const straight = {
      column: opponent.column + (opponent.column - own.column),
      row: opponent.row + (opponent.row - own.row),
    };

    if (inBoard(straight) && !isStepBlocked(state.walls, opponent, straight)) {
      moves.push(straight);
      continue;
    }

    // Blocked behind the opponent: step diagonally around them instead.
    const isVerticalJump = own.column === opponent.column;

    const sides: Cell[] = isVerticalJump
      ? [
          { column: opponent.column - 1, row: opponent.row },
          { column: opponent.column + 1, row: opponent.row },
        ]
      : [
          { column: opponent.column, row: opponent.row - 1 },
          { column: opponent.column, row: opponent.row + 1 },
        ];

    for (const side of sides) {
      if (inBoard(side) && !isStepBlocked(state.walls, opponent, side)) moves.push(side);
    }
  }

  return moves;
}

export function legalWalls(state: WallRaceState, player: Player): Wall[] {
  if (state.wallsLeft[player] === 0) return [];

  return allWalls().filter((wall) => canPlaceWall(state, wall));
}

/** Fewest steps from `from` to `goalRow`, ignoring pawns, or Infinity when walled in. */
export function shortestPath(walls: readonly Wall[], from: Cell, goalRow: number): number {
  const distance = new Map<number, number>([[from.row * BOARD_SIZE + from.column, 0]]);
  const queue: Cell[] = [from];

  for (let head = 0; head < queue.length; head++) {
    const current = queue[head] as Cell;
    const steps = distance.get(current.row * BOARD_SIZE + current.column) as number;
    if (current.row === goalRow) return steps;

    for (const next of neighbours(walls, current)) {
      const key = next.row * BOARD_SIZE + next.column;

      if (!distance.has(key)) {
        distance.set(key, steps + 1);
        queue.push(next);
      }
    }
  }

  return Infinity;
}

export function winner(state: WallRaceState): null | Player {
  if (state.pawns.you.row === GOAL_ROW.you) return 'you';
  if (state.pawns.cpu.row === GOAL_ROW.cpu) return 'cpu';

  return null;
}

function allWalls(): Wall[] {
  const walls: Wall[] = [];

  for (let row = 0; row < WALL_GRID; row++) {
    for (let column = 0; column < WALL_GRID; column++) {
      walls.push({ column, direction: 'horizontal', row }, { column, direction: 'vertical', row });
    }
  }

  return walls;
}

/** How much better the position is for `player`: the opponent's path minus their own. */
function lead(state: WallRaceState, player: Player): number {
  const own = shortestPath(state.walls, state.pawns[player], GOAL_ROW[player]);

  const opponent = shortestPath(
    state.walls,
    state.pawns[otherPlayer(player)],
    GOAL_ROW[otherPlayer(player)]
  );

  return opponent - own;
}

function neighbours(walls: readonly Wall[], from: Cell): Cell[] {
  return STEPS.map((step) => ({
    column: from.column + step.column,
    row: from.row + step.row,
  })).filter((to) => inBoard(to) && !isStepBlocked(walls, from, to));
}

function wallsConflict(first: Wall, second: Wall): boolean {
  if (first.direction === second.direction) {
    if (first.direction === 'horizontal') {
      return first.row === second.row && Math.abs(first.column - second.column) <= 1;
    }

    return first.column === second.column && Math.abs(first.row - second.row) <= 1;
  }

  // A horizontal and a vertical wall of the same crossing would cut through each other.
  return first.row === second.row && first.column === second.column;
}

/** How often the CPU plays a random legal move instead of its best one. */
const CPU_RANDOMNESS: Record<Difficulty, number> = { easy: 0.35, hard: 0, medium: 0.1 };

export function chooseCpuMove(state: WallRaceState, difficulty: Difficulty): Move {
  const moves: Move[] = [
    ...legalMoves(state, 'cpu').map((cell): Move => ({ cell, type: 'move' })),
    ...legalWalls(state, 'cpu').map((wall): Move => ({ type: 'wall', wall })),
  ];

  if (chance(CPU_RANDOMNESS[difficulty])) {
    // Random, but never a pointless wall: stepping is the fallback when none are worth it.
    const steps = moves.filter((move) => move.type === 'move');

    return pick(steps.length > 0 ? steps : moves);
  }

  let best = moves[0] as Move;
  let bestScore = -Infinity;

  for (const move of moves) {
    const score = lead(applyMove(state, move), 'cpu') + (move.type === 'move' ? 0.25 : 0);

    if (score > bestScore) {
      bestScore = score;
      best = move;
    }
  }

  return best;
}
