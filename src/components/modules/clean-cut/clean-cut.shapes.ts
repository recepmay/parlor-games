import { POLYGONS, sparkle } from './clean-cut.polygons';

export interface Decoration {
  /** SVG path data, drawn on top of each piece (and clipped to it). */
  d: string;
  /** Stroke only; decorations never change the cut area. */
  width: number;
}

/** A point in the 0–100 square every shape is drawn in. */
export type Point = readonly [number, number];

export interface Shape {
  decorations: readonly Decoration[];
  /** CSS colour for the body. */
  fill: string;
  id: ShapeId;
  /** The outline. The cut percentages are computed from exactly this polygon. */
  outline: readonly Point[];
}

export const SHAPE_IDS = [
  'watermelon',
  'diamond',
  'eiffel-tower',
  'star',
  'heart',
  'moon',
  'lightning',
  'leaf',
  'house',
  'arrow',
  'bell',
  'butterfly',
  'cat-face',
  'circle',
  'cross',
  'crown',
  'fish',
  'flower',
  'flowerpot',
  'gear',
  'hexagon',
  'kite',
  'mushroom',
  'octagon',
  'pentagon',
  'pine-tree',
  'rocket',
  'sailboat',
  'shield',
  'sparkle',
  'square',
  'teardrop',
  'triangle',
] as const;
export type ShapeId = (typeof SHAPE_IDS)[number];

const round = (value: number) => Math.round(value * 100) / 100;
const createPoint = (x: number, y: number): Point => [round(x), round(y)];

/** The right-hand outline of the tower is mirrored to build a symmetrical silhouette. */
function eiffelTower(): Point[] {
  const right: Point[] = [
    [50, 3],
    [51.6, 14],
    [53.4, 27],
    [55.6, 35],
    [59, 36.5],
    [59, 40.5],
    [56.8, 40.5],
    [59.6, 56],
    [64.5, 58],
    [64.5, 62.5],
    [61.5, 62.5],
    [68, 80],
    [72, 97],
    [62.5, 97],
  ];
  const arch: Point[] = [
    [59.5, 88],
    [56, 80.5],
    [50, 77],
  ];
  const left = right.map(([x, y]): Point => [100 - x, y]).reverse();
  const archLeft = arch.map(([x, y]): Point => [100 - x, y]).reverse();
  // spire → down the right side → arch (right foot to left foot) → up the left side
  return [...right, ...arch, ...archLeft.slice(1), ...left.slice(0, -1)].map(([x, y]) =>
    createPoint(x, y)
  );
}

function ellipse(
  centerX: number,
  centerY: number,
  radiusX: number,
  radiusY: number,
  steps = 120
): Point[] {
  return Array.from({ length: steps }, (_, index) => {
    const angle = (index / steps) * Math.PI * 2;
    return createPoint(centerX + radiusX * Math.cos(angle), centerY + radiusY * Math.sin(angle));
  });
}

function heart(): Point[] {
  const raw = Array.from({ length: 120 }, (_, index) => {
    const t = (index / 120) * Math.PI * 2;
    return [
      16 * Math.sin(t) ** 3,
      -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)),
    ] as const;
  });
  // The curve spans about x ±16, y -12..+17; fit it into the box with a margin.
  const scale = 2.6;
  return raw.map(([x, y]) => createPoint(50 + x * scale, 46 + (y + 2.5) * scale));
}

function leaf(): Point[] {
  const steps = 40;
  const top = Array.from({ length: steps + 1 }, (_, index) => {
    const progress = index / steps;
    return createPoint(6 + 88 * progress, 52 - 40 * Math.sin(Math.PI * progress) ** 0.9);
  });
  const bottom = Array.from({ length: steps - 1 }, (_, index) => {
    const progress = 1 - (index + 1) / steps;
    return createPoint(6 + 88 * progress, 52 + 26 * Math.sin(Math.PI * progress) ** 0.9);
  });
  return [...top, ...bottom];
}

/** A crescent: the part of a big circle that a smaller, offset circle does not cover. */
function moon(): Point[] {
  const firstCircle = { r: 44, x: 48, y: 50 };
  const secondCircle = { r: 34, x: 68, y: 42 };
  const distance = Math.hypot(secondCircle.x - firstCircle.x, secondCircle.y - firstCircle.y);
  const phi = Math.atan2(secondCircle.y - firstCircle.y, secondCircle.x - firstCircle.x);
  const delta = Math.acos(
    (firstCircle.r ** 2 + distance ** 2 - secondCircle.r ** 2) / (2 * firstCircle.r * distance)
  );
  const phi2 = phi + Math.PI;
  const delta2 = Math.acos(
    (secondCircle.r ** 2 + distance ** 2 - firstCircle.r ** 2) / (2 * secondCircle.r * distance)
  );
  const steps = 70;
  const outer = Array.from({ length: steps + 1 }, (_, index) => {
    const angle = phi + delta + (index / steps) * (2 * Math.PI - 2 * delta);
    return createPoint(
      firstCircle.x + firstCircle.r * Math.cos(angle),
      firstCircle.y + firstCircle.r * Math.sin(angle)
    );
  });
  // The inner arc runs from the outer arc's last point back to its first.
  const inner = Array.from({ length: steps + 1 }, (_, index) => {
    const angle = phi2 - delta2 + (index / steps) * 2 * delta2;
    return createPoint(
      secondCircle.x + secondCircle.r * Math.cos(angle),
      secondCircle.y + secondCircle.r * Math.sin(angle)
    );
  });
  const end = outer[outer.length - 1] as Point;
  const first = inner[0] as Point;
  const last = inner[inner.length - 1] as Point;
  const distanceBetween = (firstPoint: Point, secondPoint: Point) =>
    Math.hypot(firstPoint[0] - secondPoint[0], firstPoint[1] - secondPoint[1]);
  return [
    ...outer,
    ...(distanceBetween(end, first) <= distanceBetween(end, last) ? inner : [...inner].reverse()),
  ];
}

function star(centerX: number, centerY: number, outer: number, inner: number, points = 5): Point[] {
  return Array.from({ length: points * 2 }, (_, index) => {
    const angle = -Math.PI / 2 + (index * Math.PI) / points;
    const radius = index % 2 === 0 ? outer : inner;
    return createPoint(centerX + radius * Math.cos(angle), centerY + radius * Math.sin(angle));
  });
}

const watermelonStripes = [-24, -12, 0, 12, 24].map((x) => ({
  d: `M ${50 + x} 14 C ${50 + x * 1.5} 34 ${50 + x * 1.5} 66 ${50 + x} 86`,
  width: 4,
}));

/** A plain, undecorated shape: only its outline and colour matter. */
function simpleShape(id: ShapeId, fill: string, outline: readonly Point[]): Shape {
  return { decorations: [], fill, id, outline };
}

export const SHAPES: Record<ShapeId, Shape> = {
  arrow: simpleShape('arrow', 'var(--sun-500)', POLYGONS.arrow),
  bell: simpleShape('bell', 'var(--sun-300)', POLYGONS.bell),
  butterfly: simpleShape('butterfly', 'var(--rose-500)', POLYGONS.butterfly),
  'cat-face': simpleShape('cat-face', 'var(--flame-500)', POLYGONS['cat-face']),
  circle: simpleShape('circle', 'var(--cobalt-300)', POLYGONS.circle),
  cross: simpleShape('cross', 'var(--rose-500)', POLYGONS.cross),
  crown: simpleShape('crown', 'var(--sun-500)', POLYGONS.crown),
  diamond: {
    decorations: [
      {
        d: 'M 5 40 H 95 M 24 20 L 38 40 L 50 92 L 62 40 L 76 20 M 38 40 L 50 20 L 62 40',
        width: 1.6,
      },
    ],
    fill: '#5fd4ff',
    id: 'diamond',
    outline: [
      createPoint(24, 20),
      createPoint(76, 20),
      createPoint(95, 40),
      createPoint(50, 92),
      createPoint(5, 40),
    ],
  },
  'eiffel-tower': {
    decorations: [
      { d: 'M 46 40 L 54 56 M 54 40 L 46 56 M 42 62 L 58 80 M 58 62 L 42 80', width: 1.4 },
    ],
    fill: 'var(--ink-600)',
    id: 'eiffel-tower',
    outline: eiffelTower(),
  },
  fish: simpleShape('fish', 'var(--cobalt-300)', POLYGONS.fish),
  flower: simpleShape('flower', 'var(--rose-500)', POLYGONS.flower),
  flowerpot: simpleShape('flowerpot', 'var(--flame-500)', POLYGONS.flowerpot),
  gear: simpleShape('gear', 'var(--ink-600)', POLYGONS.gear),
  heart: {
    decorations: [{ d: 'M 24 30 C 24 24 30 20 36 22', width: 3 }],
    fill: 'var(--rose-500)',
    id: 'heart',
    outline: heart(),
  },
  hexagon: simpleShape('hexagon', 'var(--mint-500)', POLYGONS.hexagon),
  house: {
    decorations: [
      { d: 'M 42 92 V 66 H 58 V 92 M 24 58 H 36 V 70 H 24 Z M 64 58 H 76 V 70 H 64 Z', width: 2 },
    ],
    fill: 'var(--flame-500)',
    id: 'house',
    outline: [
      createPoint(6, 50),
      createPoint(50, 10),
      createPoint(94, 50),
      createPoint(84, 50),
      createPoint(84, 92),
      createPoint(16, 92),
      createPoint(16, 50),
    ],
  },
  kite: simpleShape('kite', 'var(--flame-500)', POLYGONS.kite),
  leaf: {
    decorations: [
      {
        d: 'M 6 52 C 36 50 64 46 94 52 M 40 50 L 52 30 M 56 49 L 68 36 M 40 51 L 52 66 M 56 51 L 68 62',
        width: 1.8,
      },
    ],
    fill: 'var(--mint-500)',
    id: 'leaf',
    outline: leaf(),
  },
  lightning: {
    decorations: [],
    fill: 'var(--sun-500)',
    id: 'lightning',
    outline: [
      createPoint(62, 3),
      createPoint(20, 56),
      createPoint(45, 56),
      createPoint(36, 97),
      createPoint(82, 38),
      createPoint(56, 38),
      createPoint(76, 3),
    ],
  },
  moon: { decorations: [], fill: 'var(--sun-300)', id: 'moon', outline: moon() },
  mushroom: simpleShape('mushroom', 'var(--rose-500)', POLYGONS.mushroom),
  octagon: simpleShape('octagon', 'var(--cobalt-300)', POLYGONS.octagon),
  pentagon: simpleShape('pentagon', 'var(--sun-300)', POLYGONS.pentagon),
  'pine-tree': simpleShape('pine-tree', 'var(--mint-500)', POLYGONS['pine-tree']),
  rocket: simpleShape('rocket', 'var(--ink-600)', POLYGONS.rocket),
  sailboat: simpleShape('sailboat', 'var(--cobalt-300)', POLYGONS.sailboat),
  shield: simpleShape('shield', 'var(--cobalt-300)', POLYGONS.shield),
  sparkle: simpleShape('sparkle', 'var(--sun-500)', sparkle()),
  square: simpleShape('square', 'var(--mint-500)', POLYGONS.square),
  star: { decorations: [], fill: 'var(--sun-500)', id: 'star', outline: star(50, 54, 46, 19) },
  teardrop: simpleShape('teardrop', 'var(--cobalt-300)', POLYGONS.teardrop),
  triangle: simpleShape('triangle', 'var(--flame-500)', POLYGONS.triangle),
  watermelon: {
    decorations: watermelonStripes,
    fill: 'var(--mint-500)',
    id: 'watermelon',
    outline: ellipse(50, 50, 46, 36),
  },
};
