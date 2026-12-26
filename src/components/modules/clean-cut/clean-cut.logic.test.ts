import { describe, expect, it } from 'vitest';

import {
  buildRounds,
  clipToSide,
  cpuCut,
  cutScore,
  lineFromPoints,
  offsetForShare,
  polygonArea,
  ROUND_COUNT,
  smallerShare,
  splitShape,
} from './clean-cut.logic';
import { type Point } from './clean-cut.points';
import { SHAPE_IDS, SHAPES } from './clean-cut.shapes';

function gridShare(outline: readonly Point[], line: { angle: number; offset: number }): number {
  const rad = (line.angle * Math.PI) / 180;
  const [normalX, normalY] = [-Math.sin(rad), Math.cos(rad)];
  let total = 0;
  let insideCount = 0;
  const step = 0.5;

  for (let x = 0; x <= 100; x += step) {
    for (let y = 0; y <= 100; y += step) {
      if (!inside([x + step / 2, y + step / 2], outline)) continue;
      total++;
      if ((x + step / 2 - 50) * normalX + (y + step / 2 - 50) * normalY - line.offset > 0)
        insideCount++;
    }
  }

  return (insideCount / total) * 100;
}

/** Independent check: sample a fine grid and count points inside the outline on each side. */
function inside(point: Point, polygon: readonly Point[]): boolean {
  let hit = false;

  for (
    let index = 0, previousIndex = polygon.length - 1;
    index < polygon.length;
    previousIndex = index++
  ) {
    const [currentX, currentY] = polygon[index] as Point;
    const [previousX, previousY] = polygon[previousIndex] as Point;
    if (
      currentY > point[1] !== previousY > point[1] &&
      point[0] <
        ((previousX - currentX) * (point[1] - currentY)) / (previousY - currentY) + currentX
    )
      hit = !hit;
  }

  return hit;
}

describe('shapes', () => {
  it.each(SHAPE_IDS)('%s has a real outline that stays inside the 0–100 board', (id) => {
    const { outline } = SHAPES[id];
    expect(outline.length).toBeGreaterThanOrEqual(5);
    expect(polygonArea(outline)).toBeGreaterThan(500);
    outline.forEach(([x, y]) => {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(100);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(100);
    });
  });
});

describe('cutting', () => {
  it('the two pieces always add up to the whole shape', () => {
    SHAPE_IDS.forEach((id) => {
      const { outline } = SHAPES[id];

      for (const angle of [0, 33, 90, 141]) {
        for (const offset of [-20, 0, 17]) {
          const { firstPiece: firstPolygon, secondPiece: secondPolygon } = splitShape(outline, {
            angle,
            offset,
          });

          expect(
            polygonArea(firstPolygon) + polygonArea(secondPolygon),
            `${id} ${angle}/${offset}`
          ).toBeCloseTo(polygonArea(outline), 6);
        }
      }
    });
  });

  it('matches an independent point-sampling count for every shape, including concave ones', () => {
    SHAPE_IDS.forEach((id) => {
      const { outline } = SHAPES[id];

      for (const line of [
        { angle: 20, offset: 8 },
        { angle: 100, offset: -12 },
        { angle: 155, offset: 0 },
      ]) {
        expect(
          splitShape(outline, line).firstPieceShare,
          `${id} ${JSON.stringify(line)}`
        ).toBeCloseTo(gridShare(outline, line), 0);
      }
    });
  }, 30_000);

  it('a line missing the shape leaves one empty piece and a 0 / 100 split', () => {
    const { outline } = SHAPES.star;
    const miss = splitShape(outline, { angle: 0, offset: 200 });
    expect(miss.firstPieceShare).toBe(0);
    expect(clipToSide(outline, { angle: 0, offset: 200 }, 1)).toHaveLength(0);
  });

  it('finds the offset for any requested share', () => {
    SHAPE_IDS.forEach((id) => {
      const { outline } = SHAPES[id];

      for (const share of [10, 25, 42, 50]) {
        const offset = offsetForShare(outline, 63, share);
        expect(
          splitShape(outline, { angle: 63, offset }).firstPieceShare,
          `${id} ${share}`
        ).toBeCloseTo(share, 3);
      }
    });
  });

  it('builds a line from two points and rejects tiny drags', () => {
    expect(lineFromPoints([10, 10], [12, 11])).toBeNull();
    const line = lineFromPoints([50, 10], [50, 90]);
    expect(line?.angle).toBeCloseTo(90, 6);
    expect(line?.offset).toBeCloseTo(0, 6);
  });

  it('a vertical line through the middle halves a symmetrical shape', () => {
    const line = lineFromPoints([50, 0], [50, 100]);
    expect(line).not.toBeNull();
    ['diamond', 'eiffel-tower', 'star', 'heart', 'house', 'watermelon'].forEach((id) => {
      expect(
        splitShape(SHAPES[id as keyof typeof SHAPES].outline, line!).firstPieceShare,
        id
      ).toBeCloseTo(50, 0);
    });
  });
});

describe('scoring and rounds', () => {
  it('measures the smaller piece and scores 5 points per point of error', () => {
    expect(smallerShare(62)).toBe(38);
    expect(smallerShare(38)).toBe(38);
    expect(cutScore(42, 42)).toBe(100);
    expect(cutScore(40, 42)).toBe(90);
    expect(cutScore(5, 42)).toBe(0);
  });

  it('deals five different shapes, one of them in half', () => {
    for (let index = 0; index < 50; index++) {
      const rounds = buildRounds();
      expect(rounds).toHaveLength(ROUND_COUNT);
      expect(new Set(rounds.map((round) => round.shape)).size).toBe(ROUND_COUNT);
      expect(rounds.filter((round) => round.target === 50)).toHaveLength(1);
      rounds.forEach((round) => {
        expect(round.target).toBeGreaterThanOrEqual(10);
        expect(round.target).toBeLessThanOrEqual(50);
      });
    }
  });

  it('the CPU cut lands near the target, tighter on hard', () => {
    const spread = (difficulty: 'easy' | 'hard') => {
      let total = 0;

      for (let index = 0; index < 60; index++) {
        const line = cpuCut(SHAPES.heart, 30, difficulty);
        total += Math.abs(
          smallerShare(splitShape(SHAPES.heart.outline, line).firstPieceShare) - 30
        );
      }

      return total / 60;
    };

    expect(spread('hard')).toBeLessThan(spread('easy'));
    expect(spread('hard')).toBeLessThan(3);
  });
});
