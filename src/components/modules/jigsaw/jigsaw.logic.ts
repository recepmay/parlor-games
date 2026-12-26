import type { Difficulty } from '@/types/game';

import { shuffle } from '@/libraries/utilities/game/random';

export interface Grid {
  columns: number;
  rows: number;
}

export interface JigsawState extends Grid {
  hintsUsed: number;
  /** Piece ids from the bottom of the heap to the top. */
  pieceOrder: readonly number[];
  pieces: readonly Piece[];
  tray: TrayPlace;
}

/**
 * Everything is measured in pieces: a piece is one unit wide and high. The picture frame is
 * `columns` wide and `rows` high, with the tray of loose pieces below or beside it.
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

/** Where the loose pieces lie: under the picture, or next to it when the screen is wide. */
export type TrayPlace = 'below' | 'beside';

export const GRIDS: Record<Difficulty, Grid> = {
  easy: { columns: 3, rows: 3 },
  hard: { columns: 5, rows: 5 },
  medium: { columns: 4, rows: 4 },
};

/** How close to its place, as a share of a piece, a dropped piece snaps into it. */
export const SNAP_DISTANCE = 0.35;

/** The tray is a little less deep than the picture. The rows of pieces in it overlap to fit. */
const TRAY_DEPTH_SHARE = 0.8;
const TRAY_MARGIN = 0.1;

/** How far a loose piece can lie from the middle of its spot, so that the tray looks like a heap. */
const TRAY_JITTER = 0.08;

/** How far the tray reaches away from the picture. The picture is square, so it is the same either way. */
export const trayDepth = (grid: Grid): number => grid.rows * TRAY_DEPTH_SHARE;

/** The size of the whole play area, picture and tray together. */
export const areaSize = (grid: Grid, tray: TrayPlace): { height: number; width: number } =>
  tray === 'below'
    ? { height: grid.rows + trayDepth(grid), width: grid.columns }
    : { height: grid.rows, width: grid.columns + trayDepth(grid) };

/** A new puzzle with every piece loose, laid out over the tray in a random order. */
export function createPuzzle(
  grid: Grid,
  random: () => number,
  tray: TrayPlace = 'below'
): JigsawState {
  const pieceCount = grid.columns * grid.rows;

  // Spots go row by row. The piece on each spot lies over the ones before it, like fanned cards.
  const pieceOrder = shuffle(
    Array.from({ length: pieceCount }, (_, id) => id),
    random
  );

  const columnStep = (grid.columns - 1 - 2 * TRAY_MARGIN) / (grid.columns - 1);
  const rowStep = (trayDepth(grid) - 1 - 2 * TRAY_MARGIN) / (grid.rows - 1);
  const jitter = () => (random() * 2 - 1) * TRAY_JITTER;

  const pieces = Array.from({ length: pieceCount }, (_, id): Piece => {
    const spot = pieceOrder.indexOf(id);

    return {
      column: id % grid.columns,
      id,
      isPlaced: false,
      row: Math.floor(id / grid.columns),
      x: TRAY_MARGIN + (spot % grid.columns) * columnStep + jitter(),
      y: grid.rows + TRAY_MARGIN + Math.floor(spot / grid.columns) * rowStep + jitter(),
    };
  });

  return moveTray({ ...grid, hintsUsed: 0, pieceOrder, pieces, tray: 'below' }, tray);
}

/** Puts the tray in another place, and the loose pieces with it. Placed pieces stay in the picture. */
export function moveTray(state: JigsawState, tray: TrayPlace): JigsawState {
  if (state.tray === tray) return state;

  return {
    ...state,
    pieces: state.pieces.map((piece) =>
      piece.isPlaced ? piece : { ...piece, x: piece.y, y: piece.x }
    ),
    tray,
  };
}

const pieceById = (state: JigsawState, id: number): Piece | undefined =>
  state.pieces.find((piece) => piece.id === id);

/** Keeps a piece inside the play area. */
export function clampPosition(
  state: Pick<JigsawState, 'columns' | 'rows' | 'tray'>,
  x: number,
  y: number
): { x: number; y: number } {
  const { height, width } = areaSize(state, state.tray);

  return {
    x: Math.min(width - 1, Math.max(0, x)),
    y: Math.min(height - 1, Math.max(0, y)),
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
