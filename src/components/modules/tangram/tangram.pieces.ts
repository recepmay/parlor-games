import {
  centroidOf,
  type Point,
  type Polygon,
  translate,
  withConsistentWinding,
} from './tangram.geometry';

export type PieceKind = 'large' | 'medium' | 'parallelogram' | 'small' | 'square';

/** The seven pieces of a tangram: two large triangles, a medium one, two small ones, a square and a parallelogram. */
export const PIECE_KINDS: readonly PieceKind[] = [
  'large',
  'large',
  'medium',
  'small',
  'small',
  'square',
  'parallelogram',
];

/** The pieces cut from a square four units wide, which is how a tangram is made. */
export interface Slot {
  kind: PieceKind;
  polygon: Polygon;
}

const point = (x: number, y: number): Point => ({ x, y });

export const SQUARE_SLOTS: readonly Slot[] = [
  { kind: 'large', polygon: [point(0, 0), point(4, 0), point(2, 2)] },
  { kind: 'large', polygon: [point(0, 0), point(2, 2), point(0, 4)] },
  { kind: 'medium', polygon: [point(4, 4), point(4, 2), point(2, 4)] },
  { kind: 'small', polygon: [point(4, 0), point(4, 2), point(3, 1)] },
  { kind: 'small', polygon: [point(1, 3), point(3, 3), point(2, 2)] },
  { kind: 'square', polygon: [point(2, 2), point(3, 1), point(4, 2), point(3, 3)] },
  { kind: 'parallelogram', polygon: [point(0, 4), point(2, 4), point(3, 3), point(1, 3)] },
];

const centredShape = (kind: PieceKind): Polygon => {
  const polygon = (SQUARE_SLOTS.find((slot) => slot.kind === kind) as Slot).polygon;
  const centre = centroidOf(polygon);

  return withConsistentWinding(translate(polygon, { x: -centre.x, y: -centre.y }));
};

/** The shape of each kind of piece, centred on the origin, so that turning it keeps it in place. */
export const BASE_SHAPES: Record<PieceKind, Polygon> = {
  large: centredShape('large'),
  medium: centredShape('medium'),
  parallelogram: centredShape('parallelogram'),
  small: centredShape('small'),
  square: centredShape('square'),
};

/** The area of the whole tangram, in square units. */
export const TOTAL_AREA = 16;
