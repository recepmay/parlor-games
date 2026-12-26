import type { Difficulty } from '@/types/game';

import { drawFresh } from '@/libraries/utilities/game/fresh-picks';
import { gaussian, randomInt, shuffle } from '@/libraries/utilities/game/random';

import { type Point } from './clean-cut.points';
import { type Shape, SHAPE_IDS, type ShapeId, SHAPES } from './clean-cut.shapes';

export const ROUND_COUNT = 5;
const CENTER: Point = [50, 50];

/** Far enough to clear every shape from any line through the box. */
const REACH = 150;

/**
 * A straight cut. `angle` is the direction of the blade in degrees (0–180),
 * `offset` is how far the blade sits from the middle of the board, measured along its normal.
 */
export interface Line {
  angle: number;
  offset: number;
}

export interface Round {
  shape: ShapeId;
  /** The share, in percent, that the smaller piece should be. 50 means "in half". */
  target: number;
}

const rad = (deg: number) => (deg * Math.PI) / 180;
const direction = (angle: number): Point => [Math.cos(rad(angle)), Math.sin(rad(angle))];
const normal = (angle: number): Point => [-Math.sin(rad(angle)), Math.cos(rad(angle))];

export interface Split {
  /** The piece on the positive side of the normal, and the other one. */
  firstPiece: Point[];
  /** Share of the whole outline that piece A covers, 0–100. */
  firstPieceShare: number;
  secondPiece: Point[];
}

/** Area centroid of a polygon, for placing a label on a piece. */
export function centroid(polygon: readonly Point[]): Point {
  let area = 0;
  let centroidX = 0;
  let centroidY = 0;

  for (let index = 0; index < polygon.length; index++) {
    const [startX, startY] = polygon[index] as Point;
    const [endX, endY] = polygon[(index + 1) % polygon.length] as Point;
    const cross = startX * endY - endX * startY;
    area += cross;
    centroidX += (startX + endX) * cross;
    centroidY += (startY + endY) * cross;
  }

  if (area === 0) return CENTER;

  return [centroidX / (3 * area), centroidY / (3 * area)];
}

/** Sutherland–Hodgman against one half-plane. Exact for concave outlines when only the area is needed. */
export function clipToSide(polygon: readonly Point[], line: Line, keep: -1 | 1): Point[] {
  const out: Point[] = [];

  for (let index = 0; index < polygon.length; index++) {
    const current = polygon[index] as Point;
    const previous = polygon[(index + polygon.length - 1) % polygon.length] as Point;
    const dCurrent = side(current, line) * keep;
    const dPrevious = side(previous, line) * keep;

    if (dCurrent >= 0 !== dPrevious >= 0) {
      const t = dPrevious / (dPrevious - dCurrent);
      out.push([
        previous[0] + (current[0] - previous[0]) * t,
        previous[1] + (current[1] - previous[1]) * t,
      ]);
    }

    if (dCurrent >= 0) out.push(current);
  }

  return out;
}

/** Unsigned polygon area (shoelace). */
export function polygonArea(polygon: readonly Point[]): number {
  let sum = 0;

  for (let index = 0; index < polygon.length; index++) {
    const [startX, startY] = polygon[index] as Point;
    const [endX, endY] = polygon[(index + 1) % polygon.length] as Point;
    sum += startX * endY - endX * startY;
  }

  return Math.abs(sum) / 2;
}

export function splitShape(outline: readonly Point[], line: Line): Split {
  const firstPolygon = clipToSide(outline, line, 1);
  const secondPolygon = clipToSide(outline, line, -1);
  const total = polygonArea(outline);

  return {
    firstPiece: firstPolygon,
    firstPieceShare: total === 0 ? 0 : (polygonArea(firstPolygon) / total) * 100,
    secondPiece: secondPolygon,
  };
}

/** Signed distance of a point from the line, positive on the "A" side. */
function side(point: Point, line: Line): number {
  const [normalX, normalY] = normal(line.angle);

  return (point[0] - CENTER[0]) * normalX + (point[1] - CENTER[1]) * normalY - line.offset;
}

/** The share, in percent, of the smaller piece (0–50). */
export const smallerShare = (shareA: number): number => Math.min(shareA, 100 - shareA);

/** Two far-apart points on the line, for drawing it across the whole board. */
export function lineEnds(line: Line): [Point, Point] {
  const [deltaX, deltaY] = direction(line.angle);
  const [normalX, normalY] = normal(line.angle);
  const mid: Point = [CENTER[0] + normalX * line.offset, CENTER[1] + normalY * line.offset];

  return [
    [mid[0] - deltaX * REACH, mid[1] - deltaY * REACH],
    [mid[0] + deltaX * REACH, mid[1] + deltaY * REACH],
  ];
}

/** The line through two points, or null if they are too close to define a direction. */
export function lineFromPoints(startPoint: Point, endPoint: Point, minLength = 6): Line | null {
  const deltaX = endPoint[0] - startPoint[0];
  const deltaY = endPoint[1] - startPoint[1];
  const length = Math.hypot(deltaX, deltaY);
  if (length < minLength) return null;
  let angle = (Math.atan2(deltaY, deltaX) * 180) / Math.PI;
  if (angle < 0) angle += 180;
  if (angle >= 180) angle -= 180;
  const [normalX, normalY] = normal(angle);

  return {
    angle,
    offset: (startPoint[0] - CENTER[0]) * normalX + (startPoint[1] - CENTER[1]) * normalY,
  };
}

/** Unit vector pointing from the cut towards piece A. Pieces slide apart along it. */
export const pieceDirection = (line: Line): Point => normal(line.angle);

/** 100 for an exact cut, losing 5 points per percentage point of error. */
export function cutScore(actualSmaller: number, target: number): number {
  return Math.max(0, Math.round(100 - Math.abs(actualSmaller - target) * 5));
}

/**
 * The offset at which piece A covers `share` percent of the outline, for a given blade angle.
 * Piece A shrinks as the offset grows, so a binary search converges.
 */
export function offsetForShare(outline: readonly Point[], angle: number, share: number): number {
  let low = -REACH;
  let high = REACH;

  for (let index = 0; index < 48; index++) {
    const mid = (low + high) / 2;
    if (splitShape(outline, { angle, offset: mid }).firstPieceShare > share) low = mid;
    else high = mid;
  }

  return (low + high) / 2;
}

/** Standard deviation of the CPU's aim, in percentage points of the shape. */
const AIM_ERROR: Record<Difficulty, number> = { easy: 6, hard: 1, medium: 2.8 };

/** Five different shapes: one "in half", the rest at awkward percentages. */
export function buildRounds(): Round[] {
  const shapes = drawFresh(
    { keyOf: (shapeId) => shapeId, scope: 'clean-cut' },
    SHAPE_IDS,
    ROUND_COUNT
  );

  const targets = new Set<number>([50]);
  while (targets.size < ROUND_COUNT) targets.add(randomInt(10, 46));

  return shuffle(shapes).map((shape, index) => ({ shape, target: [...targets][index] as number }));
}

/** The CPU picks a random blade angle, then places it where its (imperfect) eye says the share is. */
export function cpuCut(shape: Shape, target: number, difficulty: Difficulty): Line {
  const angle = randomInt(0, 180) + Math.random();
  const aimed = Math.min(50, Math.max(1, target + gaussian(0, AIM_ERROR[difficulty])));

  return { angle, offset: offsetForShare(shape.outline, angle, aimed) };
}

export { SHAPES };
