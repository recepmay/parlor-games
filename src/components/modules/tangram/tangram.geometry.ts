export interface Point {
  x: number;
  y: number;
}

export type Polygon = readonly Point[];

/** Two measurements closer than this are the same measurement. It absorbs rounding in the square roots. */
const TOLERANCE = 1e-6;

/** Shapes may touch along an edge. They overlap only if one reaches further into the other than this. */
const OVERLAP_DEPTH = 1e-4;
const STEP_DEGREES = 45;
export const ROTATION_STEPS = 360 / STEP_DEGREES;

export const centroidOf = (polygon: Polygon): Point => ({
  x: polygon.reduce((sum, point) => sum + point.x, 0) / polygon.length,
  y: polygon.reduce((sum, point) => sum + point.y, 0) / polygon.length,
});

/** The area of a polygon, whichever way round its corners are listed. */
export function areaOf(polygon: Polygon): number {
  let twice = 0;
  polygon.forEach((point, index) => {
    const next = polygon[(index + 1) % polygon.length] as Point;
    twice += point.x * next.y - next.x * point.y;
  });

  return Math.abs(twice) / 2;
}

export const translate = (polygon: Polygon, offset: Point): Point[] =>
  polygon.map((point) => ({ x: point.x + offset.x, y: point.y + offset.y }));

export function boundsOf(polygons: readonly Polygon[]) {
  const points = polygons.flat();
  const columns = points.map((point) => point.x);
  const rows = points.map((point) => point.y);

  return {
    bottom: Math.max(...rows),
    left: Math.min(...columns),
    right: Math.max(...columns),
    top: Math.min(...rows),
  };
}

/** Mirrors left to right, then turns clockwise by a number of 45 degree steps, around the origin. */
export function orient(polygon: Polygon, rotationSteps: number, isFlipped: boolean): Point[] {
  const radians = (rotationSteps * STEP_DEGREES * Math.PI) / 180;
  const cosine = Math.cos(radians);
  const sine = Math.sin(radians);

  return withConsistentWinding(
    polygon.map((point) => {
      const x = isFlipped ? -point.x : point.x;

      return { x: x * cosine - point.y * sine, y: x * sine + point.y * cosine };
    })
  );
}

/** Lists the corners in the same direction round, so that touching edges of two shapes run opposite ways. */
export function withConsistentWinding(polygon: Polygon): Point[] {
  let twice = 0;
  polygon.forEach((point, index) => {
    const next = polygon[(index + 1) % polygon.length] as Point;
    twice += point.x * next.y - next.x * point.y;
  });

  return twice < 0 ? [...polygon].reverse() : [...polygon];
}

/** The directions that are perpendicular to the edges of a convex polygon. */
const normalsOf = (polygon: Polygon): Point[] =>
  polygon.map((point, index) => {
    const next = polygon[(index + 1) % polygon.length] as Point;
    const length = Math.hypot(next.x - point.x, next.y - point.y);

    return { x: -(next.y - point.y) / length, y: (next.x - point.x) / length };
  });

const projectOnto = (polygon: Polygon, axis: Point) => {
  const values = polygon.map((point) => point.x * axis.x + point.y * axis.y);

  return { high: Math.max(...values), low: Math.min(...values) };
};

/** Whether two convex polygons share some area. Touching along an edge or at a corner does not count. */
export function polygonsOverlap(first: Polygon, second: Polygon): boolean {
  for (const axis of [...normalsOf(first), ...normalsOf(second)]) {
    const one = projectOnto(first, axis);
    const other = projectOnto(second, axis);
    if (Math.min(one.high, other.high) - Math.max(one.low, other.low) <= OVERLAP_DEPTH)
      return false;
  }

  return true;
}

/**
 * Whether two polygons have the same corners, wherever they sit, within a tolerance. Both are
 * measured from their centres, so this asks whether they are the same shape turned the same way.
 */
export function sameShape(first: Polygon, second: Polygon, tolerance = 1e-3): boolean {
  const firstCentre = centroidOf(first);
  const secondCentre = centroidOf(second);
  const firstCorners = translate(first, { x: -firstCentre.x, y: -firstCentre.y });
  const secondCorners = translate(second, { x: -secondCentre.x, y: -secondCentre.y });

  const isNear = (point: Point, others: Polygon) =>
    others.some((other) => Math.hypot(other.x - point.x, other.y - point.y) <= tolerance);

  return (
    firstCorners.length === secondCorners.length &&
    firstCorners.every((point) => isNear(point, secondCorners)) &&
    secondCorners.every((point) => isNear(point, firstCorners))
  );
}

/** Whether two polygons share a stretch of edge, so that they are joined rather than just touching at a corner. */
export function shareEdge(first: Polygon, second: Polygon): boolean {
  for (let index = 0; index < first.length; index++) {
    const start = first[index] as Point;
    const end = first[(index + 1) % first.length] as Point;
    const length = Math.hypot(end.x - start.x, end.y - start.y);
    const direction = { x: (end.x - start.x) / length, y: (end.y - start.y) / length };

    for (let other = 0; other < second.length; other++) {
      const from = second[other] as Point;
      const to = second[(other + 1) % second.length] as Point;

      const along = (point: Point) =>
        (point.x - start.x) * direction.x + (point.y - start.y) * direction.y;

      const across = (point: Point) =>
        Math.abs((point.x - start.x) * direction.y - (point.y - start.y) * direction.x);

      if (across(from) > TOLERANCE * 100 || across(to) > TOLERANCE * 100) continue;
      const low = Math.max(0, Math.min(along(from), along(to)));
      const high = Math.min(length, Math.max(along(from), along(to)));
      if (high - low > TOLERANCE * 100) return true;
    }
  }

  return false;
}
