import type { Difficulty } from '@/types/game';

import { drawIntegerFromSeed, randomFromSeed } from '@/libraries/utilities/seeded-random';

import {
  areaOf,
  boundsOf,
  centroidOf,
  orient,
  type Point,
  type Polygon,
  polygonsOverlap,
  ROTATION_STEPS,
  sameShape,
  translate,
} from './tangram.geometry';
import {
  BASE_SHAPES,
  PIECE_KINDS,
  type PieceKind,
  type Slot,
  SQUARE_SLOTS,
} from './tangram.pieces';

/** The play area, in units: the silhouette goes on top and the loose pieces below it. */
export const AREA_WIDTH = 14;
export const SILHOUETTE_HEIGHT = 8.4;
export const AREA_HEIGHT = 15;
const SILHOUETTE_CENTRE: Point = { x: AREA_WIDTH / 2, y: SILHOUETTE_HEIGHT / 2 };
/** The largest a target may be, so that it fits in its part of the play area. */
const MAXIMUM_TARGET_WIDTH = 10;
const MAXIMUM_TARGET_HEIGHT = 7.4;

export const TARGETS_PER_GAME = 3;
export const KEY_STEP = 0.25;

export interface Rules {
  /** Whether the lines between the pieces are drawn inside the silhouette. */
  showSeams: boolean;
  /** How near a piece has to be to its place, in units, for it to snap in. */
  snapDistance: number;
}

export const RULES: Record<Difficulty, Rules> = {
  easy: { showSeams: true, snapDistance: 1 },
  hard: { showSeams: false, snapDistance: 0.45 },
  medium: { showSeams: false, snapDistance: 0.7 },
};

export interface PiecePose {
  isFlipped: boolean;
  rotation: number;
  /** Where the centre of the piece is. */
  x: number;
  y: number;
}

export interface TangramPiece extends PiecePose {
  id: number;
  isPlaced: boolean;
  kind: PieceKind;
  /** Where the piece was last left in a place that was free. */
  lastFree: Point;
  /** The slot the piece fills, once it is placed. */
  slot: null | number;
}

export interface TangramState {
  difficulty: Difficulty;
  hintsUsed: number;
  /** Piece ids from the bottom of the heap to the top. */
  pieceOrder: readonly number[];
  pieces: readonly TangramPiece[];
  seed: number;
  target: Target;
  targetNumber: number;
}

export interface Target {
  slots: readonly Slot[];
}

/** The polygon a piece covers, in its current pose. */
export function polygonOf(piece: PiecePose & { kind: PieceKind }): Polygon {
  return translate(orient(BASE_SHAPES[piece.kind], piece.rotation, piece.isFlipped), piece);
}

/** Every pose that turns a piece of this kind into the polygon of a slot, found by trying them all. */
export function poseFor(kind: PieceKind, slot: Polygon): null | PiecePose {
  const centre = centroidOf(slot);
  for (const isFlipped of kind === 'parallelogram' ? [false, true] : [false]) {
    for (let rotation = 0; rotation < ROTATION_STEPS; rotation++) {
      const pose = { isFlipped, rotation, x: centre.x, y: centre.y };
      if (sameShape(polygonOf({ ...pose, kind }), slot)) return pose;
    }
  }
  return null;
}

/** The solved square, centred in the silhouette area. */
export function squareTarget(): Target {
  return { slots: centred(SQUARE_SLOTS) };
}

/**
 * A new target: the seven pieces joined edge to edge, one after another, in a shape nobody has
 * made before. Because it is made out of the pieces, it can always be solved. It returns null if
 * this try made a shape that is too wide for the screen.
 */
export function tryGenerateTarget(random: () => number): null | Target {
  const kinds = shuffled(PIECE_KINDS, random);
  const first = orient(
    BASE_SHAPES[kinds[0] as PieceKind],
    Math.floor(random() * ROTATION_STEPS),
    false
  );
  const placed: Polygon[] = [first];
  for (const kind of kinds.slice(1)) {
    const options = placementsAgainst(kind, placed);
    if (options.length === 0) return null;
    // Of a few random options, the one that makes the most compact shape, so that targets stay readable.
    let best: Polygon = options[Math.floor(random() * options.length)] as Polygon;
    for (let attempt = 0; attempt < 3; attempt++) {
      const option = options[Math.floor(random() * options.length)] as Polygon;
      if (spread([...placed, option]) < spread([...placed, best])) best = option;
    }
    placed.push(best);
  }
  const slots = centred(
    placed.map((polygon, index) => ({ kind: kinds[index] as PieceKind, polygon }))
  );
  const bounds = boundsOf(slots.map((slot) => slot.polygon));
  if (
    bounds.right - bounds.left > MAXIMUM_TARGET_WIDTH ||
    bounds.bottom - bounds.top > MAXIMUM_TARGET_HEIGHT
  )
    return null;
  return { slots };
}

function centred(slots: readonly Slot[]): Slot[] {
  const bounds = boundsOf(slots.map((slot) => slot.polygon));
  const offset = {
    x: SILHOUETTE_CENTRE.x - (bounds.left + bounds.right) / 2,
    y: SILHOUETTE_CENTRE.y - (bounds.top + bounds.bottom) / 2,
  };
  return slots.map((slot) => ({ kind: slot.kind, polygon: translate(slot.polygon, offset) }));
}

/** Every way of putting a piece of this kind against an edge of the shapes already placed, without overlapping any. */
function placementsAgainst(kind: PieceKind, placed: readonly Polygon[]): Polygon[] {
  const found: Polygon[] = [];
  for (const target of placed) {
    for (let edge = 0; edge < target.length; edge++) {
      const targetStart = target[edge] as Point;
      const targetEnd = target[(edge + 1) % target.length] as Point;
      const targetLength = Math.hypot(targetEnd.x - targetStart.x, targetEnd.y - targetStart.y);
      for (const isFlipped of kind === 'parallelogram' ? [false, true] : [false]) {
        for (let rotation = 0; rotation < ROTATION_STEPS; rotation++) {
          const shape = orient(BASE_SHAPES[kind], rotation, isFlipped);
          for (let side = 0; side < shape.length; side++) {
            const start = shape[side] as Point;
            const end = shape[(side + 1) % shape.length] as Point;
            const length = Math.hypot(end.x - start.x, end.y - start.y);
            // The two edges must run in opposite directions along the same line.
            const alignment =
              ((end.x - start.x) * (targetEnd.x - targetStart.x) +
                (end.y - start.y) * (targetEnd.y - targetStart.y)) /
              (length * targetLength);
            if (alignment > -1 + 1e-6) continue;
            for (const offset of [
              { x: targetEnd.x - start.x, y: targetEnd.y - start.y },
              { x: targetStart.x - end.x, y: targetStart.y - end.y },
            ]) {
              const moved = translate(shape, offset);
              if (!placed.some((other) => polygonsOverlap(moved, other))) found.push(moved);
            }
          }
        }
      }
    }
  }
  return found;
}

function shuffled<T>(items: readonly T[], random: () => number): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1));
    [result[index], result[other]] = [result[other] as T, result[index] as T];
  }
  return result;
}

const spread = (polygons: readonly Polygon[]): number => {
  const bounds = boundsOf(polygons);
  return bounds.right - bounds.left + (bounds.bottom - bounds.top);
};

/** A target for a seed. The same seed always gives the same target. */
export function generateTarget(seed: number): Target {
  const random = randomFromSeed(seed);
  for (let attempt = 0; attempt < 500; attempt++) {
    const target = tryGenerateTarget(random);
    if (target) return target;
  }
  return squareTarget();
}

/**
 * Where the loose pieces start, in the order of the pieces: the three big triangles on one row, and
 * the four smaller pieces on the row below.
 */
const TRAY_POSITIONS: readonly Point[] = [
  { x: 2.6, y: 10.4 },
  { x: 7, y: 10.4 },
  { x: 11.4, y: 10.4 },
  { x: 2, y: 13.6 },
  { x: 5.3, y: 13.6 },
  { x: 8.6, y: 13.6 },
  { x: 12, y: 13.6 },
];
const DEAL_ATTEMPTS = 300;

export function createGame(
  difficulty: Difficulty,
  seed: number,
  targetNumber = 1,
  hintsUsed = 0
): TangramState {
  const random = randomFromSeed(seed + targetNumber);
  const pieces = dealPieces(random);
  return {
    difficulty,
    hintsUsed,
    pieceOrder: pieces.map((piece) => piece.id),
    pieces,
    seed,
    target: targetFor(difficulty, targetNumber, seed),
    targetNumber,
  };
}

/** The first target of the easy level is the classic square. Others are made from the seed. */
export function targetFor(difficulty: Difficulty, targetNumber: number, seed: number): Target {
  if (difficulty === 'easy' && targetNumber === 1) return squareTarget();
  return generateTarget(drawIntegerFromSeed(seed, 0, 1_000_000).value + targetNumber * 7919);
}

/** Deals the pieces into the tray, turned at random. Turns are tried again until no two pieces overlap. */
function dealPieces(random: () => number): TangramPiece[] {
  let pieces: TangramPiece[] = [];
  for (let attempt = 0; attempt < DEAL_ATTEMPTS; attempt++) {
    pieces = PIECE_KINDS.map((kind, id) => {
      const position = TRAY_POSITIONS[id] as Point;
      return {
        id,
        isFlipped: kind === 'parallelogram' && random() < 0.5,
        isPlaced: false,
        kind,
        lastFree: position,
        rotation: Math.floor(random() * ROTATION_STEPS),
        slot: null,
        x: position.x,
        y: position.y,
      };
    });
    const polygons = pieces.map((piece) => polygonOf(piece));
    const isClear = polygons.every((polygon, index) =>
      polygons.slice(index + 1).every((other) => !polygonsOverlap(polygon, other))
    );
    if (isClear) break;
  }
  return pieces;
}

const pieceById = (state: TangramState, id: number): TangramPiece | undefined =>
  state.pieces.find((piece) => piece.id === id);

const update = (
  state: TangramState,
  id: number,
  changes: Partial<TangramPiece>,
  onTop = true
): TangramState => ({
  ...state,
  pieceOrder: onTop ? [...state.pieceOrder.filter((other) => other !== id), id] : state.pieceOrder,
  pieces: state.pieces.map((piece) => (piece.id === id ? { ...piece, ...changes } : piece)),
});

const clampCentre = (x: number, y: number): Point => ({
  x: Math.min(AREA_WIDTH - 1, Math.max(1, x)),
  y: Math.min(AREA_HEIGHT - 1, Math.max(1, y)),
});

export type DropResult = 'blocked' | 'free' | 'snapped';

/**
 * Lets go of a piece. If it is the right way round and near its place it snaps in and is locked.
 * If it is lying on top of a piece that is in its place it goes back to where it was.
 */
export function dropPiece(
  state: TangramState,
  id: number
): { result: DropResult; state: TangramState } {
  const piece = pieceById(state, id);
  if (!piece || piece.isPlaced) return { result: 'free', state };
  const slotIndex = slotNear(state, piece);
  if (slotIndex >= 0) {
    const centre = centroidOf((state.target.slots[slotIndex] as Slot).polygon);
    return {
      result: 'snapped',
      state: update(
        state,
        id,
        { isPlaced: true, slot: slotIndex, x: centre.x, y: centre.y },
        false
      ),
    };
  }
  if (overlapsPlaced(state, piece)) {
    return {
      result: 'blocked',
      state: update(state, id, { x: piece.lastFree.x, y: piece.lastFree.y }),
    };
  }
  return {
    result: 'free',
    state: update(state, id, { lastFree: { x: piece.x, y: piece.y } }, false),
  };
}

/** Turns a parallelogram over. Other pieces look the same on both sides, so flipping them changes nothing. */
export function flipPiece(state: TangramState, id: number): TangramState {
  const piece = pieceById(state, id);
  if (!piece || piece.isPlaced || piece.kind !== 'parallelogram') return state;
  return update(state, id, { isFlipped: !piece.isFlipped }, false);
}

/** Moves a loose piece, keeping its centre inside the play area. */
export function movePiece(state: TangramState, id: number, x: number, y: number): TangramState {
  const piece = pieceById(state, id);
  if (!piece || piece.isPlaced) return state;
  return update(state, id, clampCentre(x, y));
}

/** Whether a piece overlaps a piece that is already in its place. */
export function overlapsPlaced(state: TangramState, piece: TangramPiece): boolean {
  const polygon = polygonOf(piece);
  return state.pieces.some(
    (other) => other.isPlaced && other.id !== piece.id && polygonsOverlap(polygon, polygonOf(other))
  );
}

/** Puts one loose piece where it belongs, turned the right way. `pick` is from 0 up to but not including 1. */
export function placeHint(
  state: TangramState,
  pick: number
): { id: null | number; state: TangramState } {
  const taken = new Set(state.pieces.map((piece) => piece.slot));
  const loose = state.pieces.filter((piece) => !piece.isPlaced);
  if (loose.length === 0) return { id: null, state };
  const chosen = loose[Math.min(loose.length - 1, Math.floor(pick * loose.length))] as TangramPiece;
  const slotIndex = state.target.slots.findIndex(
    (slot, index) => slot.kind === chosen.kind && !taken.has(index)
  );
  const slot = state.target.slots[slotIndex] as Slot;
  const pose = poseFor(chosen.kind, slot.polygon) as PiecePose;
  return {
    id: chosen.id,
    state: {
      ...update(state, chosen.id, { ...pose, isPlaced: true, slot: slotIndex }, false),
      hintsUsed: state.hintsUsed + 1,
    },
  };
}

/** Turns a loose piece by whole 45 degree steps. Positive steps turn it clockwise. */
export function rotatePiece(state: TangramState, id: number, steps: number): TangramState {
  const piece = pieceById(state, id);
  if (!piece || piece.isPlaced) return state;
  return update(
    state,
    id,
    { rotation: (((piece.rotation + steps) % ROTATION_STEPS) + ROTATION_STEPS) % ROTATION_STEPS },
    false
  );
}

/** The slot a loose piece would fill where it is: the right shape, the right way round and near enough. */
export function slotNear(state: TangramState, piece: TangramPiece): number {
  const polygon = polygonOf(piece);
  const taken = new Set(state.pieces.map((entry) => entry.slot));
  return state.target.slots.findIndex(
    (slot, index) =>
      !taken.has(index) &&
      slot.kind === piece.kind &&
      sameShape(polygon, slot.polygon) &&
      Math.hypot(centroidOf(slot.polygon).x - piece.x, centroidOf(slot.polygon).y - piece.y) <=
        RULES[state.difficulty].snapDistance
  );
}

export const placedCount = (state: TangramState): number =>
  state.pieces.filter((piece) => piece.isPlaced).length;
export const isSolved = (state: TangramState): boolean =>
  placedCount(state) === state.pieces.length;
export const completionPercent = (state: TangramState): number =>
  Math.round((placedCount(state) / state.pieces.length) * 100);

/** Moves on to the next target, keeping the hints that were used. */
export function nextTarget(state: TangramState): TangramState {
  if (!isSolved(state) || state.targetNumber >= TARGETS_PER_GAME) return state;
  return createGame(state.difficulty, state.seed, state.targetNumber + 1, state.hintsUsed);
}

/** The total area of a target's pieces, which is always the same as the area of the seven pieces. */
export const targetArea = (target: Target): number =>
  target.slots.reduce((sum, slot) => sum + areaOf(slot.polygon), 0);
