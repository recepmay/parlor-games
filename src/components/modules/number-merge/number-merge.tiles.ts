import { type Board, BOARD_SIZE, type Direction } from './number-merge.logic';

/**
 * A tile on the board with an identity of its own, so it can slide from one square to another
 * instead of being redrawn in the new place.
 */
export interface Tile {
  column: number;
  id: number;
  /** A tile that has slid into another and merged with it. It is hidden once it arrives. */
  isLeaving: boolean;
  /** The tile that absorbed another one this move. */
  isMerged: boolean;
  /** The tile that appeared at the end of the last move. */
  isNew: boolean;
  row: number;
  value: number;
}

export interface TileSet {
  nextId: number;
  tiles: Tile[];
}

/**
 * Slides every tile towards one edge and merges equal neighbours once each, the same way the board
 * rules do. A tile that merges slides on top of its partner and is marked as leaving.
 */
export function slideTiles(tiles: readonly Tile[], direction: Direction): Tile[] {
  const slid: Tile[] = [];

  for (let line = 0; line < BOARD_SIZE; line += 1) {
    const inLine = tiles
      .filter((tile) => !tile.isLeaving && lineAndDistance(direction, tile).line === line)
      .toSorted(
        (first, second) =>
          lineAndDistance(direction, first).distance - lineAndDistance(direction, second).distance
      );

    const placed: Tile[] = [];

    for (const tile of inLine) {
      const last = placed.at(-1);

      if (last && !last.isMerged && last.value === tile.value) {
        last.value *= 2;
        last.isMerged = true;
        slid.push({ ...tile, ...squareAt(direction, line, placed.length - 1), isLeaving: true });
      } else {
        placed.push({
          ...tile,
          ...squareAt(direction, line, placed.length),
          isMerged: false,
          isNew: false,
        });
      }
    }

    slid.push(...placed);
  }

  return slid;
}

export function tilesFromBoard(board: Board, firstId: number): TileSet {
  const tiles: Tile[] = [];
  let nextId = firstId;
  board.forEach((cells, row) =>
    cells.forEach((value, column) => {
      if (value === 0) return;
      tiles.push({
        column,
        id: nextId,
        isLeaving: false,
        isMerged: false,
        isNew: false,
        row,
        value,
      });
      nextId += 1;
    })
  );

  return { nextId, tiles };
}

/** Adds the tile that appeared after a move: the one square where the two boards differ. */
export function withNewTile(
  slid: readonly Tile[],
  before: Board,
  after: Board,
  firstId: number
): TileSet {
  const tiles = [...slid];
  let nextId = firstId;
  after.forEach((cells, row) =>
    cells.forEach((value, column) => {
      if (value === (before[row] as number[])[column]) return;
      tiles.push({
        column,
        id: nextId,
        isLeaving: false,
        isMerged: false,
        isNew: true,
        row,
        value,
      });
      nextId += 1;
    })
  );

  return { nextId, tiles };
}

/** The line a tile travels along, and how far it is from the edge it moves towards. */
function lineAndDistance(direction: Direction, tile: Tile): { distance: number; line: number } {
  if (direction === 'left') return { distance: tile.column, line: tile.row };
  if (direction === 'right') return { distance: BOARD_SIZE - 1 - tile.column, line: tile.row };
  if (direction === 'up') return { distance: tile.row, line: tile.column };

  return { distance: BOARD_SIZE - 1 - tile.row, line: tile.column };
}

/** Where the tile at `place` along a line ends up on the board, for each direction. */
function squareAt(
  direction: Direction,
  line: number,
  place: number
): { column: number; row: number } {
  const far = BOARD_SIZE - 1 - place;
  if (direction === 'left') return { column: place, row: line };
  if (direction === 'right') return { column: far, row: line };
  if (direction === 'up') return { column: line, row: place };

  return { column: line, row: far };
}
