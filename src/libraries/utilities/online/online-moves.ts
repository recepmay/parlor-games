import type { Player } from '@/libraries/utilities/game/two-player';

/** A move that names one place, a cell, edge or pit. */
export interface IndexMove {
  index: number;
}

/** Taking a number of objects from one pile, as in nim. */
export interface PileMove {
  count: number;
  pileIndex: number;
}

export interface PointLimits {
  firstColumn: number;
  firstRow: number;
  lastColumn: number;
  lastRow: number;
}

/** A move to a point on a grid that may reach past its edges, as the goals do in paper soccer. */
export interface PointMove {
  column: number;
  row: number;
}

/** A move from one square to another, as in checkers. */
export interface SquareMove {
  from: number;
  to: number;
}

/**
 * A move from another device is not trusted: it must name a place that exists. The game still has
 * to check that the move is legal for the position, this only checks its shape.
 */
export function parseIndexMove(payload: unknown, placeCount: number): IndexMove | null {
  if (typeof payload !== 'object' || payload === null) return null;
  const { index } = payload as { index?: unknown };

  return typeof index === 'number' && Number.isInteger(index) && index >= 0 && index < placeCount
    ? { index }
    : null;
}

export function parsePileMove(
  payload: unknown,
  pileCount: number,
  mostObjects: number
): null | PileMove {
  if (typeof payload !== 'object' || payload === null) return null;
  const { count, pileIndex } = payload as { count?: unknown; pileIndex?: unknown };

  const isWithin = (value: unknown, lowest: number, highest: number): value is number =>
    typeof value === 'number' && Number.isInteger(value) && value >= lowest && value <= highest;

  return isWithin(pileIndex, 0, pileCount - 1) && isWithin(count, 1, mostObjects)
    ? { count, pileIndex }
    : null;
}

export function parsePointMove(payload: unknown, limits: PointLimits): null | PointMove {
  if (typeof payload !== 'object' || payload === null) return null;
  const { column, row } = payload as { column?: unknown; row?: unknown };

  const isWithin = (value: unknown, lowest: number, highest: number): value is number =>
    typeof value === 'number' && Number.isInteger(value) && value >= lowest && value <= highest;

  return isWithin(column, limits.firstColumn, limits.lastColumn) &&
    isWithin(row, limits.firstRow, limits.lastRow)
    ? { column, row }
    : null;
}

export function parseSquareMove(payload: unknown, squareCount: number): null | SquareMove {
  if (typeof payload !== 'object' || payload === null) return null;
  const { from, to } = payload as { from?: unknown; to?: unknown };

  const isSquare = (value: unknown): value is number =>
    typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < squareCount;

  return isSquare(from) && isSquare(to) ? { from, to } : null;
}

/** In a room, the host is the first player and the first guest the second. */
export function playerOfSeat(seatId: string): Player {
  return seatId === 'seat-1' ? 1 : 2;
}
