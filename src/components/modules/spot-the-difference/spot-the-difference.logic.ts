import type { Difficulty } from '@/types/game';

export type ShapeKind = 'circle' | 'ring' | 'square' | 'star' | 'triangle';
const SHAPE_KINDS: readonly ShapeKind[] = ['circle', 'ring', 'square', 'star', 'triangle'];

/** Both pictures are drawn in a square of this many units. */
export const SCENE_SIZE = 100;
export const PALETTE_SIZE = 8;

export interface Difference {
  id: number;
  kind: DifferenceKind;
  /** Where the difference is. A move has two, the old and the new place. */
  places: readonly (Point & { radius: number })[];
}

export type DifferenceKind = 'added' | 'moved' | 'recoloured' | 'removed' | 'resized' | 'rotated';

export interface Level {
  changed: Scene;
  differences: readonly Difference[];
  original: Scene;
}

export interface Point {
  x: number;
  y: number;
}

export interface Rules {
  /** How many differences the first level has. Each level has one more. */
  firstLevelDifferences: number;
  seconds: number;
  shapes: number;
}

export interface Scene {
  /** Which two palette entries the background fades between. */
  background: readonly [number, number];
  shapes: readonly Shape[];
}

export interface Shape {
  colour: number;
  /** The same shape has the same id in both pictures. */
  id: number;
  kind: ShapeKind;
  /** Half of the width, in scene units. */
  radius: number;
  rotation: number;
  x: number;
  y: number;
}

export const LEVELS = 3;
export const WRONG_CLICK_PENALTY_SECONDS = 5;
export const HINT_PENALTY_SECONDS = 10;
export const POINTS_PER_DIFFERENCE = 100;
export const POINTS_PER_SECOND_LEFT = 3;

/** How far from a difference a click still finds it, on top of the size of the shape. */
export const CLICK_TOLERANCE = 3;

export const RULES: Record<Difficulty, Rules> = {
  easy: { firstLevelDifferences: 3, seconds: 70, shapes: 12 },
  hard: { firstLevelDifferences: 5, seconds: 55, shapes: 22 },
  medium: { firstLevelDifferences: 4, seconds: 60, shapes: 17 },
};

const MINIMUM_RADIUS = 6;
const MAXIMUM_RADIUS = 10;
const EDGE_GAP = 2;
const SHAPE_GAP = 3;
const PLACEMENT_ATTEMPTS = 300;

const DIFFERENCE_TYPES: readonly DifferenceKind[] = [
  'added',
  'moved',
  'recoloured',
  'removed',
  'resized',
  'rotated',
];

const pickIndex = (length: number, random: () => number) => Math.floor(random() * length);

/** A scene of shapes that do not overlap. */
export function generateScene(shapeCount: number, random: () => number): Scene {
  const shapes: Shape[] = [];

  for (let id = 0; id < shapeCount; id++) {
    const radius = MINIMUM_RADIUS + random() * (MAXIMUM_RADIUS - MINIMUM_RADIUS);
    const shape = placeShape(id, radius, shapes, random);
    if (shape) shapes.push(shape);
  }

  const first = pickIndex(PALETTE_SIZE, random);

  return { background: [first, (first + 3 + pickIndex(3, random)) % PALETTE_SIZE], shapes };
}

function fits(candidate: Pick<Shape, 'radius' | 'x' | 'y'>, others: readonly Shape[]): boolean {
  const low = candidate.radius + EDGE_GAP;
  const high = SCENE_SIZE - candidate.radius - EDGE_GAP;
  if (candidate.x < low || candidate.x > high || candidate.y < low || candidate.y > high)
    return false;

  return others.every(
    (other) =>
      Math.hypot(other.x - candidate.x, other.y - candidate.y) >=
      other.radius + candidate.radius + SHAPE_GAP
  );
}

function placeShape(
  id: number,
  radius: number,
  others: readonly Shape[],
  random: () => number
): null | Shape {
  for (let attempt = 0; attempt < PLACEMENT_ATTEMPTS; attempt++) {
    const x = radius + EDGE_GAP + random() * (SCENE_SIZE - 2 * (radius + EDGE_GAP));
    const y = radius + EDGE_GAP + random() * (SCENE_SIZE - 2 * (radius + EDGE_GAP));

    if (fits({ radius, x, y }, others)) {
      return {
        colour: pickIndex(PALETTE_SIZE, random),
        id,
        kind: SHAPE_KINDS[pickIndex(SHAPE_KINDS.length, random)] as ShapeKind,
        radius,
        rotation: pickIndex(8, random) * 45,
        x,
        y,
      };
    }
  }

  return null;
}

const place = (shape: Pick<Shape, 'radius' | 'x' | 'y'>) => ({
  radius: shape.radius + CLICK_TOLERANCE,
  x: shape.x,
  y: shape.y,
});

export type Phase = 'finished' | 'levelWon' | 'playing' | 'timeUp';

export interface SpotState {
  difficulty: Difficulty;
  found: readonly number[];
  hintsUsed: number;
  level: Level;
  levelNumber: number;
  mistakes: number;
  phase: Phase;
  score: number;
  secondsLeft: number;
}

/** The difference that a click or tap at a point found, if it found one that is not found yet. */
export function findDifference(
  level: Level,
  point: Point,
  alreadyFound: readonly number[]
): Difference | null {
  return (
    level.differences.find(
      (difference) =>
        !alreadyFound.includes(difference.id) &&
        difference.places.some(
          (spot) => Math.hypot(spot.x - point.x, spot.y - point.y) <= spot.radius
        )
    ) ?? null
  );
}

/**
 * A level: a scene, and a copy with exactly `differenceCount` changes. Each change touches a
 * different shape, so every difference is separate and the count the player sees is the count that
 * was made.
 */
export function generateLevel(
  shapeCount: number,
  differenceCount: number,
  random: () => number
): Level {
  for (let attempt = 0; attempt < 50; attempt++) {
    const original = generateScene(shapeCount, random);
    const level = tryChange(original, differenceCount, random);
    if (level) return level;
  }

  throw new Error('Could not make a level');
}

/** Changes one shape in a way that is easy to see, or returns null if it cannot be done here. */
function changeShape(
  kind: DifferenceKind,
  shape: Shape,
  others: readonly Shape[],
  random: () => number
): null | { changed: null | Shape; places: Difference['places'] } {
  switch (kind) {
    case 'added':
      return null;

    case 'moved': {
      const moved = placeShape(shape.id, shape.radius, others, random);
      if (!moved || Math.hypot(moved.x - shape.x, moved.y - shape.y) < shape.radius * 2)
        return null;
      const changed = { ...shape, x: moved.x, y: moved.y };

      return { changed, places: [place(shape), place(changed)] };
    }

    case 'recoloured': {
      // A step of three or more palette entries is always a clearly different colour.
      const colour = (shape.colour + 3 + pickIndex(3, random)) % PALETTE_SIZE;

      return { changed: { ...shape, colour }, places: [place(shape)] };
    }

    case 'removed':
      return { changed: null, places: [place(shape)] };

    case 'resized': {
      const bigger = shape.radius * 1.5 <= MAXIMUM_RADIUS + 3;
      const radius = bigger ? shape.radius * 1.5 : shape.radius * 0.6;
      if (!fits({ radius, x: shape.x, y: shape.y }, others)) return null;

      return {
        changed: { ...shape, radius },
        places: [place({ ...shape, radius: Math.max(radius, shape.radius) })],
      };
    }

    case 'rotated':
      // A circle looks the same turned round, and a ring too.
      if (shape.kind === 'circle' || shape.kind === 'ring') return null;

      return {
        changed: { ...shape, rotation: (shape.rotation + 45 + pickIndex(2, random) * 45) % 360 },
        places: [place(shape)],
      };
  }
}

function tryChange(original: Scene, differenceCount: number, random: () => number): Level | null {
  if (original.shapes.length < differenceCount + 4) return null;
  let changedShapes: Shape[] = [...original.shapes];
  const differences: Difference[] = [];
  const untouched = original.shapes.map((shape) => shape.id);
  let nextId = Math.max(...original.shapes.map((shape) => shape.id)) + 1;

  while (differences.length < differenceCount) {
    const kind = DIFFERENCE_TYPES[pickIndex(DIFFERENCE_TYPES.length, random)] as DifferenceKind;

    if (kind === 'added') {
      const added = placeShape(nextId, MINIMUM_RADIUS + random() * 3, changedShapes, random);
      if (!added) continue;
      nextId += 1;
      changedShapes = [...changedShapes, added];
      differences.push({ id: differences.length, kind, places: [place(added)] });
      continue;
    }

    if (untouched.length === 0) return null;
    const slot = pickIndex(untouched.length, random);
    const shape = changedShapes.find((candidate) => candidate.id === untouched[slot]) as Shape;
    const others = changedShapes.filter((candidate) => candidate.id !== shape.id);
    const change = changeShape(kind, shape, others, random);

    if (!change) {
      if (random() < 0.15) untouched.splice(slot, 1);
      continue;
    }

    untouched.splice(slot, 1);
    changedShapes = change.changed
      ? changedShapes.map((candidate) =>
          candidate.id === shape.id ? (change.changed as Shape) : candidate
        )
      : others;
    differences.push({ id: differences.length, kind, places: change.places });
  }

  return {
    changed: { background: original.background, shapes: changedShapes },
    differences,
    original,
  };
}

export const differencesInLevel = (difficulty: Difficulty, levelNumber: number): number =>
  RULES[difficulty].firstLevelDifferences + levelNumber - 1;

export function createGame(difficulty: Difficulty, random: () => number): SpotState {
  return startLevel(difficulty, 1, 0, random);
}

/** Buys a hint: it costs time, and shows where one of the differences that are still hidden is. */
export function hintFor(
  state: SpotState,
  random: () => number
): { difference: Difference | null; state: SpotState } {
  const hidden = state.level.differences.filter(
    (difference) => !state.found.includes(difference.id)
  );

  if (state.phase !== 'playing' || hidden.length === 0) return { difference: null, state };
  const secondsLeft = Math.max(0, state.secondsLeft - HINT_PENALTY_SECONDS);

  return {
    difference: hidden[pickIndex(hidden.length, random)] as Difference,
    state: {
      ...state,
      hintsUsed: state.hintsUsed + 1,
      phase: secondsLeft === 0 ? 'timeUp' : 'playing',
      secondsLeft,
    },
  };
}

/** Moves on to the next level, or ends the game after the last. */
export function nextLevel(state: SpotState, random: () => number): SpotState {
  if (state.phase !== 'levelWon') return state;
  if (state.levelNumber >= LEVELS) return { ...state, phase: 'finished' };

  return startLevel(state.difficulty, state.levelNumber + 1, state.score, random);
}

/** A click or tap on either picture. A wrong one costs time. */
export function pick(
  state: SpotState,
  point: Point
): { difference: Difference | null; state: SpotState } {
  if (state.phase !== 'playing') return { difference: null, state };
  const difference = findDifference(state.level, point, state.found);

  if (!difference) {
    const secondsLeft = Math.max(0, state.secondsLeft - WRONG_CLICK_PENALTY_SECONDS);

    return {
      difference: null,
      state: {
        ...state,
        mistakes: state.mistakes + 1,
        phase: secondsLeft === 0 ? 'timeUp' : 'playing',
        secondsLeft,
      },
    };
  }

  const found = [...state.found, difference.id];
  const isComplete = found.length === state.level.differences.length;
  const levelPoints = isComplete ? state.secondsLeft * POINTS_PER_SECOND_LEFT : 0;

  return {
    difference,
    state: {
      ...state,
      found,
      phase: isComplete ? 'levelWon' : 'playing',
      score: state.score + POINTS_PER_DIFFERENCE + levelPoints,
    },
  };
}

/** One second passes. */
export function tick(state: SpotState): SpotState {
  if (state.phase !== 'playing') return state;
  const secondsLeft = state.secondsLeft - 1;

  return secondsLeft <= 0
    ? { ...state, phase: 'timeUp', secondsLeft: 0 }
    : { ...state, secondsLeft };
}

function startLevel(
  difficulty: Difficulty,
  levelNumber: number,
  score: number,
  random: () => number
): SpotState {
  const rules = RULES[difficulty];

  return {
    difficulty,
    found: [],
    hintsUsed: 0,
    level: generateLevel(rules.shapes, differencesInLevel(difficulty, levelNumber), random),
    levelNumber,
    mistakes: 0,
    phase: 'playing',
    score,
    secondsLeft: rules.seconds,
  };
}
