import type { Point } from './clean-cut.shapes';

const round = (value: number) => Math.round(value * 100) / 100;
const createPoint = (x: number, y: number): Point => [round(x), round(y)];

function flower(): Point[] {
  return Array.from({ length: 200 }, (_, index) => {
    const angle = (index / 200) * Math.PI * 2;
    const radius = 33 + 13 * Math.cos(5 * angle);
    return createPoint(50 + radius * Math.cos(angle), 50 + radius * Math.sin(angle));
  });
}

/**
 * Builds a left-right symmetrical outline from its right-hand side. The first and last points must
 * sit on the vertical centre line (x = 50); the left-hand side is the mirror image of the points between.
 */
function mirrored(rightSide: readonly Point[]): Point[] {
  const left = rightSide
    .slice(1, -1)
    .map(([x, y]) => createPoint(100 - x, y))
    .reverse();
  return [...rightSide, ...left];
}

function regularPolygon(sides: number, radius: number, startAngle: number): Point[] {
  return Array.from({ length: sides }, (_, index) => {
    const angle = startAngle + (index / sides) * Math.PI * 2;
    return createPoint(50 + radius * Math.cos(angle), 50 + radius * Math.sin(angle));
  });
}

function teardrop(): Point[] {
  const right = Array.from({ length: 41 }, (_, index) => {
    const angle = (index / 40) * Math.PI;
    return createPoint(50 + 54 * Math.sin(angle) * Math.sin(angle / 2), 50 - 44 * Math.cos(angle));
  });
  return mirrored(right);
}

function toothedWheel(teeth: number, outer: number, inner: number): Point[] {
  // Each tooth is a flat-topped trapezoid: two outer points then two inner points.
  const points: Point[] = [];
  const step = (Math.PI * 2) / teeth;
  for (let tooth = 0; tooth < teeth; tooth += 1) {
    const base = tooth * step - Math.PI / 2;
    for (const [fraction, radius] of [
      [0.0, inner],
      [0.18, outer],
      [0.5, outer],
      [0.68, inner],
    ] as const) {
      const angle = base + fraction * step;
      points.push(createPoint(50 + radius * Math.cos(angle), 50 + radius * Math.sin(angle)));
    }
  }
  return points;
}

export const POLYGONS = {
  arrow: [
    createPoint(6, 36),
    createPoint(56, 36),
    createPoint(56, 10),
    createPoint(94, 50),
    createPoint(56, 90),
    createPoint(56, 64),
    createPoint(6, 64),
  ],
  bell: mirrored([
    createPoint(50, 6),
    createPoint(60, 10),
    createPoint(66, 24),
    createPoint(70, 50),
    createPoint(78, 70),
    createPoint(92, 78),
    createPoint(92, 86),
    createPoint(50, 86),
  ]),
  butterfly: mirrored([
    createPoint(50, 40),
    createPoint(62, 12),
    createPoint(92, 18),
    createPoint(95, 46),
    createPoint(70, 52),
    createPoint(90, 68),
    createPoint(78, 92),
    createPoint(56, 68),
    createPoint(50, 62),
  ]),
  'cat-face': [
    createPoint(14, 10),
    createPoint(38, 30),
    createPoint(62, 30),
    createPoint(86, 10),
    createPoint(92, 58),
    createPoint(72, 90),
    createPoint(28, 90),
    createPoint(8, 58),
  ],
  circle: Array.from({ length: 120 }, (_, index) => {
    const angle = (index / 120) * Math.PI * 2;
    return createPoint(50 + 44 * Math.cos(angle), 50 + 44 * Math.sin(angle));
  }),
  cross: [
    createPoint(36, 8),
    createPoint(64, 8),
    createPoint(64, 36),
    createPoint(92, 36),
    createPoint(92, 64),
    createPoint(64, 64),
    createPoint(64, 92),
    createPoint(36, 92),
    createPoint(36, 64),
    createPoint(8, 64),
    createPoint(8, 36),
    createPoint(36, 36),
  ],
  crown: [
    createPoint(8, 82),
    createPoint(8, 30),
    createPoint(30, 54),
    createPoint(50, 16),
    createPoint(70, 54),
    createPoint(92, 30),
    createPoint(92, 82),
  ],
  fish: [
    createPoint(6, 50),
    createPoint(22, 32),
    createPoint(46, 26),
    createPoint(68, 34),
    createPoint(82, 48),
    createPoint(96, 30),
    createPoint(96, 70),
    createPoint(82, 52),
    createPoint(68, 66),
    createPoint(46, 74),
    createPoint(22, 68),
  ],
  flower: flower(),
  flowerpot: [
    createPoint(14, 22),
    createPoint(50, 22),
    createPoint(86, 22),
    createPoint(72, 90),
    createPoint(28, 90),
  ],
  gear: toothedWheel(10, 46, 34),
  hexagon: regularPolygon(6, 46, 0),
  kite: [
    createPoint(50, 4),
    createPoint(84, 38),
    createPoint(67, 67),
    createPoint(50, 96),
    createPoint(16, 38),
  ],
  mushroom: mirrored([
    createPoint(50, 8),
    createPoint(74, 12),
    createPoint(92, 34),
    createPoint(92, 54),
    createPoint(60, 54),
    createPoint(60, 92),
    createPoint(50, 92),
  ]),
  octagon: regularPolygon(8, 46, Math.PI / 8),
  pentagon: regularPolygon(5, 46, -Math.PI / 2),
  'pine-tree': mirrored([
    createPoint(50, 4),
    createPoint(66, 28),
    createPoint(58, 28),
    createPoint(76, 52),
    createPoint(64, 52),
    createPoint(86, 78),
    createPoint(56, 78),
    createPoint(56, 96),
    createPoint(50, 96),
  ]),
  rocket: mirrored([
    createPoint(50, 3),
    createPoint(60, 16),
    createPoint(64, 40),
    createPoint(64, 66),
    createPoint(82, 86),
    createPoint(82, 94),
    createPoint(64, 86),
    createPoint(58, 94),
    createPoint(50, 84),
  ]),
  sailboat: [
    createPoint(48, 6),
    createPoint(84, 58),
    createPoint(54, 58),
    createPoint(54, 72),
    createPoint(90, 72),
    createPoint(76, 92),
    createPoint(24, 92),
    createPoint(10, 72),
    createPoint(48, 72),
  ],
  shield: mirrored([
    createPoint(50, 6),
    createPoint(86, 18),
    createPoint(86, 50),
    createPoint(78, 72),
    createPoint(50, 94),
  ]),
  square: [
    createPoint(12, 12),
    createPoint(50, 12),
    createPoint(88, 12),
    createPoint(88, 88),
    createPoint(12, 88),
  ],
  teardrop: teardrop(),
  triangle: [
    createPoint(50, 8),
    createPoint(72, 48),
    createPoint(94, 88),
    createPoint(6, 88),
    createPoint(28, 48),
  ],
};

/** A four-pointed sparkle, built from the same star routine as the five-pointed star. */
export function sparkle(): Point[] {
  return Array.from({ length: 8 }, (_, index) => {
    const angle = -Math.PI / 2 + (index * Math.PI) / 4;
    const radius = index % 2 === 0 ? 46 : 10;
    return createPoint(50 + radius * Math.cos(angle), 50 + radius * Math.sin(angle));
  });
}
