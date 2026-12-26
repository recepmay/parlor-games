import { describe, expect, it } from 'vitest';

import { type Point } from './clean-cut.points';
import { SHAPE_IDS, SHAPES } from './clean-cut.shapes';

function isSimple(outline: readonly Point[]): boolean {
  const edges = outline.map((point, index): [Point, Point] => [
    point,
    outline[(index + 1) % outline.length] as Point,
  ]);

  for (let first = 0; first < edges.length; first += 1) {
    for (let second = first + 2; second < edges.length; second += 1) {
      if (first === 0 && second === edges.length - 1) continue;
      if (segmentsCross(edges[first] as [Point, Point], edges[second] as [Point, Point]))
        return false;
    }
  }

  return true;
}

function polygonArea(outline: readonly Point[]): number {
  return Math.abs(
    outline.reduce((total, [x, y], index) => {
      const [nextX, nextY] = outline[(index + 1) % outline.length] as Point;

      return total + (x * nextY - nextX * y) / 2;
    }, 0)
  );
}

/** Proper crossing of two segments (touching at shared endpoints does not count). */
function segmentsCross(first: [Point, Point], second: [Point, Point]): boolean {
  const orientation = (origin: Point, from: Point, to: Point) =>
    (from[0] - origin[0]) * (to[1] - origin[1]) - (from[1] - origin[1]) * (to[0] - origin[0]);

  const [start, end] = first;
  const [otherStart, otherEnd] = second;
  const first1 = orientation(start, end, otherStart);
  const first2 = orientation(start, end, otherEnd);
  const second1 = orientation(otherStart, otherEnd, start);
  const second2 = orientation(otherStart, otherEnd, end);

  return first1 * first2 < 0 && second1 * second2 < 0;
}

describe('clean cut shapes', () => {
  it('offers at least thirty different shapes', () => {
    expect(new Set(SHAPE_IDS).size).toBeGreaterThanOrEqual(30);
  });

  it.each(SHAPE_IDS)('%s is a sensible, non-crossing outline inside the field', (id) => {
    const { outline } = SHAPES[id];

    expect(SHAPES[id].id).toBe(id);
    expect(polygonArea(outline)).toBeGreaterThan(800);
    expect(isSimple(outline)).toBe(true);

    for (const [x, y] of outline) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(100);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(100);
    }
  });
});
