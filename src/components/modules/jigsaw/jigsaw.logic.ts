import type { Difficulty } from '@/types/game';

export interface Grid {
  columns: number;
  rows: number;
}

export interface JigsawState extends Grid {
  hintsUsed: number;
  /** Piece ids from the bottom of the heap to the top. */
  pieceOrder: readonly number[];
  pieces: readonly Piece[];
}

/**
 * Everything is measured in pieces: a piece is one unit wide and high. The picture frame is
 * `columns` wide and `rows` high, with the tray of loose pieces below it.
 */
export interface Piece {
  /** The column and row where the piece belongs in the picture. */
  column: number;
  id: number;
  isPlaced: boolean;
  row: number;
  /** Where the top left corner of the piece is now. */
  x: number;
  y: number;
}

export const GRIDS: Record<Difficulty, Grid> = {
  easy: { columns: 3, rows: 3 },
  hard: { columns: 5, rows: 5 },
  medium: { columns: 4, rows: 4 },
};

/** How close to its place, as a share of a piece, a dropped piece snaps into it. */
export const SNAP_DISTANCE = 0.35;
/** The tray is this much taller than the picture is wide in pieces, so that the pieces fit in it. */
const TRAY_HEIGHT_SHARE = 1.2;
const TRAY_MARGIN = 0.1;

export const trayHeight = (grid: Grid): number => Math.ceil(grid.rows * TRAY_HEIGHT_SHARE);
export const areaHeight = (grid: Grid): number => grid.rows + trayHeight(grid);

/** A new puzzle with every piece loose, scattered over the tray in a random order. */
export function createPuzzle(grid: Grid, random: () => number): JigsawState {
  const pieces: Piece[] = [];
  const tray = trayHeight(grid);
  for (let row = 0; row < grid.rows; row++) {
    for (let column = 0; column < grid.columns; column++) {
      pieces.push({
        column,
        id: row * grid.columns + column,
        isPlaced: false,
        row,
        x: TRAY_MARGIN + random() * (grid.columns - 1 - 2 * TRAY_MARGIN),
        y: grid.rows + TRAY_MARGIN + random() * (tray - 1 - 2 * TRAY_MARGIN),
      });
    }
  }
  const pieceOrder = shuffled(
    pieces.map((piece) => piece.id),
    random
  );
  return { ...grid, hintsUsed: 0, pieceOrder, pieces };
}

function shuffled<T>(items: readonly T[], random: () => number): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1));
    [result[index], result[other]] = [result[other] as T, result[index] as T];
  }
  return result;
}

const pieceById = (state: JigsawState, id: number): Piece | undefined =>
  state.pieces.find((piece) => piece.id === id);

/** Keeps a piece inside the play area. */
export function clampPosition(grid: Grid, x: number, y: number): { x: number; y: number } {
  return {
    x: Math.min(grid.columns - 1, Math.max(0, x)),
    y: Math.min(areaHeight(grid) - 1, Math.max(0, y)),
  };
}

/** Drops a piece. If it is near its place it snaps into it and stays there. */
export function dropPiece(
  state: JigsawState,
  id: number
): { snapped: boolean; state: JigsawState } {
  const piece = pieceById(state, id);
  if (!piece || piece.isPlaced || !isNearPlace(piece)) return { snapped: false, state };
  return {
    snapped: true,
    state: {
      ...state,
      // Placed pieces go to the bottom of the heap, so that loose pieces are always above them.
      pieceOrder: [id, ...state.pieceOrder.filter((other) => other !== id)],
      pieces: state.pieces.map((entry) =>
        entry.id === id ? { ...entry, isPlaced: true, x: entry.column, y: entry.row } : entry
      ),
    },
  };
}

/** Whether a piece is close enough to its place to snap into it. */
export function isNearPlace(piece: Piece): boolean {
  return Math.hypot(piece.x - piece.column, piece.y - piece.row) <= SNAP_DISTANCE;
}

/** Puts a loose piece on top of the heap and moves it. Placed pieces stay where they are. */
export function movePiece(state: JigsawState, id: number, x: number, y: number): JigsawState {
  const piece = pieceById(state, id);
  if (!piece || piece.isPlaced) return state;
  const position = clampPosition(state, x, y);
  return {
    ...state,
    pieceOrder: [...state.pieceOrder.filter((other) => other !== id), id],
    pieces: state.pieces.map((entry) => (entry.id === id ? { ...entry, ...position } : entry)),
  };
}

/** Places one loose piece for the player. Which one is chosen by `pick`, from 0 up to but not including 1. */
export function placeHint(
  state: JigsawState,
  pick: number
): { id: null | number; state: JigsawState } {
  const loose = state.pieces.filter((piece) => !piece.isPlaced);
  if (loose.length === 0) return { id: null, state };
  const chosen = loose[Math.min(loose.length - 1, Math.floor(pick * loose.length))] as Piece;
  const placed = dropPiece(
    {
      ...state,
      pieces: state.pieces.map((piece) =>
        piece.id === chosen.id ? { ...piece, x: piece.column, y: piece.row } : piece
      ),
    },
    chosen.id
  ).state;
  return { id: chosen.id, state: { ...placed, hintsUsed: state.hintsUsed + 1 } };
}

export const placedCount = (state: JigsawState): number =>
  state.pieces.filter((piece) => piece.isPlaced).length;

/** Completion as a whole percentage. */
export const completionPercent = (state: JigsawState): number =>
  Math.round((placedCount(state) / state.pieces.length) * 100);

export const isComplete = (state: JigsawState): boolean =>
  placedCount(state) === state.pieces.length;
