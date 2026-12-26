import type { Difficulty } from '@/types/game';

import { chooseTurnMove, type TurnGame } from '@/libraries/utilities/game/turn-search';
import { opponentOf, type Player } from '@/libraries/utilities/game/two-player';

/**
 * American checkers (English draughts): 8x8 board, men move and capture forward one diagonal step,
 * kings move and capture one step in any diagonal direction, a capture is compulsory, and a piece
 * that can keep capturing must do so. A man crowned in the middle of a capture stops there.
 * Player 1 starts at the bottom and moves first.
 */
export const BOARD_SIZE = 8;

/** The game is drawn after this many moves in a row with no capture and no man moved. */
export const QUIET_MOVE_LIMIT = 80;

export interface CheckersMove {
  /** The square of the captured piece, or null for a simple move. */
  captured: null | number;
  from: number;
  to: number;
}

export interface CheckersState {
  board: readonly Square[];
  endReason: 'blocked' | 'noPieces' | 'quietLimit' | null;
  /** The move that was just played, for highlighting. */
  lastMove: CheckersMove | null;
  /** Set while the player who just captured must keep capturing with the same piece. */
  mustContinueFrom: null | number;
  quietMoves: number;
  status: 'draw' | 'playing' | 'won';
  turn: Player;
  winner: null | Player;
}

export type MoveResult =
  | { ok: false; reason: 'finished' | 'illegalMove' | 'mustCapture' | 'mustContinue' | 'noPiece' }
  | { ok: true; state: CheckersState };

export interface Piece {
  kind: PieceKind;
  owner: Player;
}

export type PieceKind = 'king' | 'man';

export type Square = null | Piece;

export const squareIndex = (row: number, column: number) => row * BOARD_SIZE + column;
export const rowOf = (square: number) => Math.floor(square / BOARD_SIZE);
export const columnOf = (square: number) => square % BOARD_SIZE;

/** Only the dark squares are ever used. */
export const isDarkSquare = (square: number) => (rowOf(square) + columnOf(square)) % 2 === 1;

const isInside = (row: number, column: number) =>
  row >= 0 && row < BOARD_SIZE && column >= 0 && column < BOARD_SIZE;

const crownRowOf = (player: Player) => (player === 1 ? 0 : BOARD_SIZE - 1);

/** Every move the player to move may make now, with the compulsory-capture rule applied. */
export function legalMoves(state: CheckersState): CheckersMove[] {
  if (state.status !== 'playing') return [];
  if (state.mustContinueFrom !== null) return jumpsFrom(state.board, state.mustContinueFrom);
  const own = state.board.flatMap((piece, square) => (piece?.owner === state.turn ? [square] : []));
  const jumps = own.flatMap((square) => jumpsFrom(state.board, square));
  if (jumps.length > 0) return jumps;

  return own.flatMap((square) => stepsFrom(state.board, square));
}

export function newGame(): CheckersState {
  const board: Square[] = Array.from({ length: BOARD_SIZE * BOARD_SIZE }, (_, square) => {
    if (!isDarkSquare(square)) return null;
    if (rowOf(square) < 3) return { kind: 'man', owner: 2 };
    if (rowOf(square) >= BOARD_SIZE - 3) return { kind: 'man', owner: 1 };

    return null;
  });

  return {
    board,
    endReason: null,
    lastMove: null,
    mustContinueFrom: null,
    quietMoves: 0,
    status: 'playing',
    turn: 1,
    winner: null,
  };
}

function jumpsFrom(board: readonly Square[], square: number): CheckersMove[] {
  const piece = board[square];
  if (!piece) return [];
  const moves: CheckersMove[] = [];

  for (const rowStep of rowDirections(piece)) {
    for (const columnStep of [-1, 1]) {
      const overRow = rowOf(square) + rowStep;
      const overColumn = columnOf(square) + columnStep;
      const landRow = overRow + rowStep;
      const landColumn = overColumn + columnStep;
      if (!isInside(landRow, landColumn)) continue;
      const over = board[squareIndex(overRow, overColumn)];

      if (over && over.owner !== piece.owner && board[squareIndex(landRow, landColumn)] === null) {
        moves.push({
          captured: squareIndex(overRow, overColumn),
          from: square,
          to: squareIndex(landRow, landColumn),
        });
      }
    }
  }

  return moves;
}

/** The row directions a piece may move in: men only forward, kings both ways. */
function rowDirections(piece: Piece): readonly number[] {
  if (piece.kind === 'king') return [-1, 1];

  return piece.owner === 1 ? [-1] : [1];
}

function stepsFrom(board: readonly Square[], square: number): CheckersMove[] {
  const piece = board[square];
  if (!piece) return [];
  const moves: CheckersMove[] = [];

  for (const rowStep of rowDirections(piece)) {
    for (const columnStep of [-1, 1]) {
      const row = rowOf(square) + rowStep;
      const column = columnOf(square) + columnStep;

      if (isInside(row, column) && board[squareIndex(row, column)] === null) {
        moves.push({ captured: null, from: square, to: squareIndex(row, column) });
      }
    }
  }

  return moves;
}

const hasMoves = (state: CheckersState) => legalMoves(state).length > 0;

export const countPieces = (state: CheckersState, player: Player) =>
  state.board.filter((piece) => piece?.owner === player).length;

/** Plays one step or one jump. The state that was passed in is never changed. */
export function playMove(state: CheckersState, from: number, to: number): MoveResult {
  if (state.status !== 'playing') return { ok: false, reason: 'finished' };
  const piece = state.board[from];
  if (!piece || piece.owner !== state.turn) return { ok: false, reason: 'noPiece' };

  if (state.mustContinueFrom !== null && state.mustContinueFrom !== from) {
    return { ok: false, reason: 'mustContinue' };
  }

  const moves = legalMoves(state);
  const move = moves.find((candidate) => candidate.from === from && candidate.to === to);

  if (!move) {
    const captureIsCompulsory = moves.some((candidate) => candidate.captured !== null);
    const isJumpAttempt = Math.abs(rowOf(to) - rowOf(from)) === 2;

    return {
      ok: false,
      reason: captureIsCompulsory && !isJumpAttempt ? 'mustCapture' : 'illegalMove',
    };
  }

  const board = [...state.board];
  const crowned = piece.kind === 'man' && rowOf(to) === crownRowOf(piece.owner);
  board[from] = null;
  board[to] = crowned ? { kind: 'king', owner: piece.owner } : piece;
  if (move.captured !== null) board[move.captured] = null;

  const quietMoves = move.captured !== null || piece.kind === 'man' ? 0 : state.quietMoves + 1;
  const moved: CheckersState = { ...state, board, lastMove: move, quietMoves };

  const keepsCapturing = move.captured !== null && !crowned && jumpsFrom(board, to).length > 0;
  if (keepsCapturing) return { ok: true, state: { ...moved, mustContinueFrom: to } };

  const next: CheckersState = { ...moved, mustContinueFrom: null, turn: opponentOf(state.turn) };

  if (countPieces(next, next.turn) === 0) {
    return {
      ok: true,
      state: {
        ...next,
        endReason: 'noPieces',
        status: 'won',
        turn: state.turn,
        winner: state.turn,
      },
    };
  }

  if (!hasMoves(next)) {
    return {
      ok: true,
      state: { ...next, endReason: 'blocked', status: 'won', turn: state.turn, winner: state.turn },
    };
  }

  if (quietMoves >= QUIET_MOVE_LIMIT) {
    return { ok: true, state: { ...next, endReason: 'quietLimit', status: 'draw' } };
  }

  return { ok: true, state: next };
}

const MAN_VALUE = 100;
const KING_VALUE = 170;

/** A man is worth a little more with every row it has advanced towards its crown. */
const ADVANCE_VALUE = 4;
const WIN_VALUE = 100_000;

const pieceValue = (piece: Piece, square: number) => {
  if (piece.kind === 'king') return KING_VALUE;
  const rowsAdvanced = Math.abs(rowOf(square) - crownRowOf(opponentOf(piece.owner)));

  return MAN_VALUE + rowsAdvanced * ADVANCE_VALUE;
};

const TURN_GAME: TurnGame<CheckersState, CheckersMove> = {
  listMoves: legalMoves,
  play: (state, move) => {
    const played = playMove(state, move.from, move.to);

    return played.ok ? played.state : state;
  },
  score: (state, player) => {
    if (state.winner !== null) return state.winner === player ? WIN_VALUE : -WIN_VALUE;

    return state.board.reduce((total, piece, square) => {
      if (!piece) return total;
      const value = pieceValue(piece, square);

      return total + (piece.owner === player ? value : -value);
    }, 0);
  },
  turnOf: (state) => state.turn,
};

/** The computer's next step or jump. It is asked again when it has to keep capturing. */
export const chooseCpuMove = (
  state: CheckersState,
  difficulty: Difficulty,
  random?: () => number
): CheckersMove | undefined => chooseTurnMove(TURN_GAME, state, difficulty, random);
