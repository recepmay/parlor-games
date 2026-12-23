import type { Difficulty } from '@/types/game';

import { chooseTurnMove, type TurnGame } from '@/libraries/utilities/turn-search';
import { opponentOf, type Player, PLAYERS } from '@/libraries/utilities/two-player';

export const BOARD_SIZES = [6, 8, 10] as const;
export type BoardSize = (typeof BOARD_SIZES)[number];

/** How many turns each player gets, chosen in the setup. */
export const TURNS_PER_PLAYER_OPTIONS = [8, 12, 16] as const;

export type Cell = 0 | Player;

export type ClaimResult =
  | { ok: false; reason: 'finished' | 'notAdjacent' | 'occupied' | 'outside' }
  | { ok: true; state: TerritoryState };

export type SetupResult =
  { ok: false; reason: 'size' | 'turns' } | { ok: true; state: TerritoryState };

export interface TerritoryState {
  board: readonly Cell[];
  endReason: 'noMoves' | 'turnLimit' | null;
  /** The cell claimed last, for highlighting. */
  lastClaim: null | number;
  size: BoardSize;
  status: 'draw' | 'playing' | 'won';
  turn: Player;
  turnsPerPlayer: number;
  /** How many turns each player has taken. */
  turnsTaken: Readonly<Record<Player, number>>;
  winner: null | Player;
}

const NEIGHBOURS = [
  { column: 0, row: -1 },
  { column: 1, row: 0 },
  { column: 0, row: 1 },
  { column: -1, row: 0 },
] as const;

/** The empty cells next to a player's territory, which they may claim. */
export function claimableCells(
  state: Pick<TerritoryState, 'board' | 'size'>,
  player: Player
): number[] {
  const claimable = new Set<number>();
  state.board.forEach((owner, cell) => {
    if (owner !== player) return;
    for (const neighbour of neighboursOf(state.size, cell)) {
      if (state.board[neighbour] === 0) claimable.add(neighbour);
    }
  });
  return [...claimable].sort((first, second) => first - second);
}

export function createTerritory(size: number, turnsPerPlayer: number): SetupResult {
  if (!BOARD_SIZES.some((allowed) => allowed === size)) return { ok: false, reason: 'size' };
  if (!Number.isInteger(turnsPerPlayer) || turnsPerPlayer < 1 || turnsPerPlayer > size * size) {
    return { ok: false, reason: 'turns' };
  }
  const board: Cell[] = Array<Cell>(size * size).fill(0);
  board[startingCell(1, size)] = 1;
  board[startingCell(2, size)] = 2;
  const state: TerritoryState = {
    board,
    endReason: null,
    lastClaim: null,
    size: size as BoardSize,
    status: 'playing',
    turn: 1,
    turnsPerPlayer,
    turnsTaken: { 1: 0, 2: 0 },
    winner: null,
  };
  return { ok: true, state };
}

/**
 * Empty regions that touch only one player's cells and the board edge belong to that player,
 * so a player who closes off a pocket gets it without spending turns.
 */
export function fillEnclosures(board: readonly Cell[], size: number): Cell[] {
  const filled = [...board];
  const visited = new Set<number>();
  filled.forEach((owner, start) => {
    if (owner !== 0 || visited.has(start)) return;
    const region: number[] = [];
    const bordering = new Set<Player>();
    const pending = [start];
    visited.add(start);
    while (pending.length > 0) {
      const cell = pending.pop() as number;
      region.push(cell);
      for (const neighbour of neighboursOf(size, cell)) {
        const neighbourOwner = filled[neighbour] ?? 0;
        if (neighbourOwner === 0) {
          if (!visited.has(neighbour)) {
            visited.add(neighbour);
            pending.push(neighbour);
          }
        } else {
          bordering.add(neighbourOwner);
        }
      }
    }
    const [only] = [...bordering];
    if (bordering.size === 1 && only !== undefined) {
      for (const cell of region) filled[cell] = only;
    }
  });
  return filled;
}

export function neighboursOf(size: number, cell: number): number[] {
  const row = Math.floor(cell / size);
  const column = cell % size;
  return NEIGHBOURS.flatMap((step) => {
    const nextRow = row + step.row;
    const nextColumn = column + step.column;
    const inside = nextRow >= 0 && nextRow < size && nextColumn >= 0 && nextColumn < size;
    return inside ? [nextRow * size + nextColumn] : [];
  });
}

/** Each player starts in a corner: player 1 top left, player 2 bottom right. */
export function startingCell(player: Player, size: number) {
  return player === 1 ? 0 : size * size - 1;
}

export const countCells = (state: Pick<TerritoryState, 'board'>, player: Player) =>
  state.board.filter((owner) => owner === player).length;

export const turnsLeft = (state: TerritoryState, player: Player) =>
  Math.max(0, state.turnsPerPlayer - state.turnsTaken[player]);

/** Claims an empty cell next to the player's own territory. The state that was passed in is never changed. */
export function claimCell(state: TerritoryState, cell: number): ClaimResult {
  if (state.status !== 'playing') return { ok: false, reason: 'finished' };
  if (!Number.isInteger(cell) || cell < 0 || cell >= state.size * state.size) {
    return { ok: false, reason: 'outside' };
  }
  if (state.board[cell] !== 0) return { ok: false, reason: 'occupied' };
  if (!claimableCells(state, state.turn).includes(cell))
    return { ok: false, reason: 'notAdjacent' };

  const claimed = state.board.map((owner, position) => (position === cell ? state.turn : owner));
  const board = fillEnclosures(claimed, state.size);
  const turnsTaken = { ...state.turnsTaken, [state.turn]: state.turnsTaken[state.turn] + 1 };
  const moved: TerritoryState = { ...state, board, lastClaim: cell, turnsTaken };

  const limitReached = PLAYERS.every((player) => turnsTaken[player] >= state.turnsPerPlayer);
  if (limitReached) return { ok: true, state: finish(moved, 'turnLimit') };

  const next = opponentOf(state.turn);
  const nextCanMove =
    claimableCells(moved, next).length > 0 && turnsTaken[next] < state.turnsPerPlayer;
  const sameCanMove =
    claimableCells(moved, state.turn).length > 0 && turnsTaken[state.turn] < state.turnsPerPlayer;
  if (nextCanMove) return { ok: true, state: { ...moved, turn: next } };
  // A player who cannot claim anything passes, and play carries on with the other player.
  if (sameCanMove) return { ok: true, state: moved };
  return { ok: true, state: finish(moved, 'noMoves') };
}

/** Whether the cell sits on the edge of its owner's territory next to another owner or an empty cell, for drawing borders. */
export function ownerAt(
  state: Pick<TerritoryState, 'board' | 'size'>,
  row: number,
  column: number
): Cell | null {
  if (row < 0 || row >= state.size || column < 0 || column >= state.size) return null;
  return state.board[row * state.size + column] ?? 0;
}

function finish(state: TerritoryState, endReason: 'noMoves' | 'turnLimit'): TerritoryState {
  const first = countCells(state, 1);
  const second = countCells(state, 2);
  const winner: null | Player = first === second ? null : first > second ? 1 : 2;
  return { ...state, endReason, status: winner === null ? 'draw' : 'won', winner };
}

/** True when the player to move has to pass because they cannot claim anything. */
export const hasPassed = (before: TerritoryState, after: TerritoryState) =>
  after.status === 'playing' && before.turn === after.turn;

const WIN_VALUE = 100_000;
const CELL_VALUE = 10;

const TURN_GAME: TurnGame<TerritoryState, number> = {
  listMoves: (state) => (state.status === 'playing' ? claimableCells(state, state.turn) : []),
  play: (state, cell) => {
    const claimed = claimCell(state, cell);
    return claimed.ok ? claimed.state : state;
  },
  score: (state, player) => {
    if (state.winner !== null) return state.winner === player ? WIN_VALUE : -WIN_VALUE;
    const opponent = opponentOf(player);
    const cellLead = countCells(state, player) - countCells(state, opponent);
    // Room to grow decides who can still close off a pocket.
    const roomLead = claimableCells(state, player).length - claimableCells(state, opponent).length;
    return cellLead * CELL_VALUE + roomLead;
  },
  turnOf: (state) => state.turn,
};

/** The cell the computer claims. */
export const chooseCpuCell = (
  state: TerritoryState,
  difficulty: Difficulty,
  random?: () => number
): number | undefined => chooseTurnMove(TURN_GAME, state, difficulty, random);
