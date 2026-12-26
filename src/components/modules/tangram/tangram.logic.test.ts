import { describe, expect, it } from 'vitest';

import {
  areaOf,
  boundsOf,
  centroidOf,
  type Polygon,
  polygonsOverlap,
  sameShape,
  shareEdge,
} from './tangram.geometry';
import {
  AREA_HEIGHT,
  AREA_WIDTH,
  completionPercent,
  createGame,
  dropPiece,
  flipPiece,
  generateTarget,
  isSolved,
  movePiece,
  nextTarget,
  overlapsPlaced,
  placedCount,
  placeHint,
  polygonOf,
  poseFor,
  rotatePiece,
  RULES,
  SILHOUETTE_HEIGHT,
  slotNear,
  squareTarget,
  type TangramState,
  targetArea,
  TARGETS_PER_GAME,
} from './tangram.logic';
import { BASE_SHAPES, PIECE_KINDS, SQUARE_SLOTS, TOTAL_AREA } from './tangram.pieces';

const SEEDS = Array.from({ length: 40 }, (_, index) => index * 997 + 5);

/** Every pair of pieces of a target, to check they only touch and never overlap. */
function expectNoOverlap(polygons: readonly Polygon[]) {
  for (let first = 0; first < polygons.length; first++) {
    for (let second = first + 1; second < polygons.length; second++) {
      expect(polygonsOverlap(polygons[first] as Polygon, polygons[second] as Polygon)).toBe(false);
    }
  }
}

/** Whether every piece of a target is joined to the rest by a shared edge. */
function isConnected(polygons: readonly Polygon[]): boolean {
  const seen = new Set<number>([0]);
  const queue = [0];

  for (let head = 0; head < queue.length; head++) {
    polygons.forEach((other, index) => {
      if (!seen.has(index) && shareEdge(polygons[queue[head] as number] as Polygon, other)) {
        seen.add(index);
        queue.push(index);
      }
    });
  }

  return seen.size === polygons.length;
}

describe('the pieces', () => {
  it('are the seven of a tangram, and their areas add up to the whole square', () => {
    expect(PIECE_KINDS).toHaveLength(7);
    expect(SQUARE_SLOTS.reduce((sum, slot) => sum + areaOf(slot.polygon), 0)).toBeCloseTo(
      TOTAL_AREA,
      6
    );

    const areas = Object.fromEntries(
      Object.entries(BASE_SHAPES).map(([kind, shape]) => [kind, areaOf(shape)])
    );

    expect(areas.large).toBeCloseTo(4, 6);
    expect(areas.medium).toBeCloseTo(2, 6);
    expect(areas.small).toBeCloseTo(1, 6);
    expect(areas.square).toBeCloseTo(2, 6);
    expect(areas.parallelogram).toBeCloseTo(2, 6);
  });

  it('cut the square into pieces that touch but never overlap, and that fill the square', () => {
    expectNoOverlap(SQUARE_SLOTS.map((slot) => slot.polygon));
    const bounds = boundsOf(SQUARE_SLOTS.map((slot) => slot.polygon));

    expect(bounds).toMatchObject({ bottom: 4, left: 0, right: 4, top: 0 });
    expect(isConnected(SQUARE_SLOTS.map((slot) => slot.polygon))).toBe(true);
  });

  it('are centred on the origin, so that turning them keeps them in place', () => {
    for (const shape of Object.values(BASE_SHAPES)) {
      expect(centroidOf(shape).x).toBeCloseTo(0, 6);
      expect(centroidOf(shape).y).toBeCloseTo(0, 6);
    }
  });
});

describe('geometry', () => {
  const square: Polygon = [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: 1, y: 1 },
    { x: 0, y: 1 },
  ];

  const move = (polygon: Polygon, x: number, y: number) =>
    polygon.map((point) => ({ x: point.x + x, y: point.y + y }));

  it('tells overlapping from touching', () => {
    expect(polygonsOverlap(square, move(square, 0.5, 0.5))).toBe(true);
    expect(polygonsOverlap(square, move(square, 1, 0))).toBe(false);
    expect(polygonsOverlap(square, move(square, 1, 1))).toBe(false);
    expect(polygonsOverlap(square, move(square, 3, 0))).toBe(false);
  });

  it('tells a shared edge from a shared corner', () => {
    expect(shareEdge(square, move(square, 1, 0))).toBe(true);
    expect(shareEdge(square, move(square, 1, 0.5))).toBe(true);
    expect(shareEdge(square, move(square, 1, 1))).toBe(false);
    expect(shareEdge(square, move(square, 2, 0))).toBe(false);
  });

  it('knows when two polygons are the same shape the same way round', () => {
    expect(sameShape(square, move(square, 5, 5))).toBe(true);
    expect(sameShape(BASE_SHAPES.small, move(BASE_SHAPES.medium, 0, 0))).toBe(false);
  });
});

describe('generated targets', () => {
  it('use each of the seven pieces once, with no overlap, and add up to the area of the pieces', () => {
    for (const seed of SEEDS) {
      const { slots } = generateTarget(seed);

      expect(slots.map((slot) => slot.kind).sort()).toEqual([...PIECE_KINDS].sort());
      expectNoOverlap(slots.map((slot) => slot.polygon));
      expect(targetArea({ slots })).toBeCloseTo(TOTAL_AREA, 5);
    }
  });

  it('are joined into one shape, every piece sharing an edge with another', () => {
    for (const seed of SEEDS)
      expect(isConnected(generateTarget(seed).slots.map((slot) => slot.polygon))).toBe(true);
  });

  it('fit in the silhouette part of the play area', () => {
    for (const seed of SEEDS) {
      const bounds = boundsOf(generateTarget(seed).slots.map((slot) => slot.polygon));

      expect(bounds.left).toBeGreaterThan(0);
      expect(bounds.right).toBeLessThan(AREA_WIDTH);
      expect(bounds.top).toBeGreaterThan(0);
      expect(bounds.bottom).toBeLessThan(SILHOUETTE_HEIGHT);
    }
  });

  it('can be solved: every piece can be turned to fit its slot', () => {
    for (const seed of SEEDS.slice(0, 15)) {
      for (const slot of generateTarget(seed).slots) {
        const pose = poseFor(slot.kind, slot.polygon);

        expect(pose).not.toBeNull();
        expect(
          sameShape(
            polygonOf({ ...(pose as NonNullable<typeof pose>), kind: slot.kind }),
            slot.polygon
          )
        ).toBe(true);
      }
    }
  });

  it('are the same for the same seed, and different for other seeds', () => {
    expect(generateTarget(11)).toEqual(generateTarget(11));

    const silhouettes = new Set(
      SEEDS.map((seed) =>
        JSON.stringify(
          generateTarget(seed).slots.map((slot) =>
            slot.polygon.map((point) => [point.x.toFixed(2), point.y.toFixed(2)])
          )
        )
      )
    );

    expect(silhouettes.size).toBeGreaterThan(30);
  });
});

describe('a new game', () => {
  const game = () => createGame('medium', 77);

  it('starts with seven loose pieces in the tray, below the silhouette', () => {
    const state = game();

    expect(state.pieces).toHaveLength(7);

    for (const piece of state.pieces) {
      expect(piece.isPlaced).toBe(false);
      expect(piece.y).toBeGreaterThan(SILHOUETTE_HEIGHT);
      expect(piece.y).toBeLessThan(AREA_HEIGHT);
    }
  });

  it('keeps the loose pieces in the tray from overlapping each other, so that none is hidden', () => {
    for (const seed of SEEDS.slice(0, 15))
      expectNoOverlap(createGame('hard', seed).pieces.map((piece) => polygonOf(piece)));
  });

  it('starts the easy level with the classic square, and the others with made-up shapes', () => {
    expect(createGame('easy', 5).target).toEqual(squareTarget());
    expect(createGame('medium', 5).target).not.toEqual(squareTarget());
  });

  it('gets harder: the pieces have to be nearer to snap, and the seams are hidden', () => {
    expect(RULES.easy.snapDistance).toBeGreaterThan(RULES.medium.snapDistance);
    expect(RULES.medium.snapDistance).toBeGreaterThan(RULES.hard.snapDistance);
    expect(RULES.easy.showSeams).toBe(true);
    expect(RULES.hard.showSeams).toBe(false);
  });
});

describe('moving and turning pieces', () => {
  it('moves a piece, keeps it in the play area, and puts it on top', () => {
    const state = movePiece(createGame('medium', 1), 3, -10, 99);

    expect(state.pieces[3]?.x).toBe(1);
    expect(state.pieces[3]?.y).toBe(AREA_HEIGHT - 1);
    expect(state.pieceOrder.at(-1)).toBe(3);
  });

  it('turns a piece in 45 degree steps, in both directions, all the way round', () => {
    let state = createGame('medium', 1);
    const start = state.pieces[0]?.rotation as number;
    state = rotatePiece(state, 0, 1);
    expect(state.pieces[0]?.rotation).toBe((start + 1) % 8);

    state = rotatePiece(rotatePiece(state, 0, -1), 0, -start);
    expect(state.pieces[0]?.rotation).toBe(0);
    expect(rotatePiece(state, 0, -1).pieces[0]?.rotation).toBe(7);
  });

  it('only flips the parallelogram, which is the only piece that looks different on its back', () => {
    const state = createGame('medium', 1);
    const parallelogram = state.pieces.find((piece) => piece.kind === 'parallelogram');
    const triangle = state.pieces[0];

    const flipped = flipPiece(state, parallelogram?.id as number).pieces[
      parallelogram?.id as number
    ];

    expect(flipped?.isFlipped).toBe(!parallelogram?.isFlipped);
    expect(flipPiece(state, triangle?.id as number)).toBe(state);
  });
});

/** The state of a game where one piece is dropped on its slot, turned the right way. */
function withPieceOnSlot(state: TangramState, id: number, offset = { x: 0, y: 0 }) {
  const piece = state.pieces[id] as TangramState['pieces'][number];

  const slotIndex = state.target.slots.findIndex(
    (slot, index) => slot.kind === piece.kind && !state.pieces.some((other) => other.slot === index)
  );

  const slot = state.target.slots[slotIndex]!;
  const pose = poseFor(piece.kind, slot.polygon)!;
  const centre = centroidOf(slot.polygon);

  return {
    slotIndex,
    state: movePiece(
      {
        ...state,
        pieces: state.pieces.map((entry) => (entry.id === id ? { ...entry, ...pose } : entry)),
      },
      id,
      centre.x + offset.x,
      centre.y + offset.y
    ),
  };
}

describe('dropping pieces', () => {
  it('snaps a piece that is the right way round and near enough, and locks it', () => {
    const { state } = withPieceOnSlot(createGame('medium', 9), 2, { x: 0.3, y: -0.3 });
    const dropped = dropPiece(state, 2);

    expect(dropped.result).toBe('snapped');
    expect(dropped.state.pieces[2]?.isPlaced).toBe(true);
    expect(movePiece(dropped.state, 2, 1, 1)).toBe(dropped.state);
    expect(rotatePiece(dropped.state, 2, 1)).toBe(dropped.state);
  });

  it('does not snap a piece that is too far away, or turned the wrong way', () => {
    const far = withPieceOnSlot(createGame('medium', 9), 2, { x: 3, y: 0 }).state;
    expect(dropPiece(far, 2).result).not.toBe('snapped');

    const near = withPieceOnSlot(createGame('medium', 9), 2).state;
    const turned = rotatePiece(near, 2, 1);
    expect(slotNear(turned, turned.pieces[2] as TangramState['pieces'][number])).toBe(-1);
  });

  it('lets either large triangle fill either large slot', () => {
    const game = createGame('medium', 9);
    const larges = game.pieces.filter((piece) => piece.kind === 'large').map((piece) => piece.id);
    let state = game;

    for (const id of larges) {
      state = dropPiece(withPieceOnSlot(state, id).state, id).state;
    }

    expect(
      state.pieces
        .filter((piece) => piece.isPlaced)
        .map((piece) => piece.slot)
        .sort()
    ).toHaveLength(2);
    expect(
      new Set(state.pieces.filter((piece) => piece.isPlaced).map((piece) => piece.slot)).size
    ).toBe(2);
  });

  it('sends a piece back to where it was if it is dropped on top of a piece that is in place', () => {
    let state = createGame('hard', 21);
    state = dropPiece(withPieceOnSlot(state, 2).state, 2).state;
    const slot = state.pieces[2] as TangramState['pieces'][number];
    const other = state.pieces[3] as TangramState['pieces'][number];
    const home = { x: other.x, y: other.y };
    state = movePiece(state, 3, slot.x, slot.y);

    expect(overlapsPlaced(state, state.pieces[3] as TangramState['pieces'][number])).toBe(true);
    const dropped = dropPiece(state, 3);
    expect(dropped.result).toBe('blocked');
    expect(dropped.state.pieces[3]).toMatchObject(home);
  });

  it('remembers a free place as somewhere to come back to', () => {
    let state = createGame('medium', 3);
    state = movePiece(state, 1, 4, 12);
    const dropped = dropPiece(state, 1);

    expect(dropped.result).toBe('free');
    expect(dropped.state.pieces[1]?.lastFree).toEqual({ x: 4, y: 12 });
  });
});

describe('hints and solving', () => {
  it('a hint places one loose piece in its slot and counts', () => {
    const state = createGame('medium', 4);
    const { id, state: hinted } = placeHint(state, 0.3);

    expect(id).not.toBeNull();
    expect(placedCount(hinted)).toBe(1);
    expect(hinted.hintsUsed).toBe(1);
    expect(hinted.pieces[id as number]?.isPlaced).toBe(true);
  });

  it('solves the target after seven hints, with every piece on its own slot', () => {
    for (const difficulty of ['easy', 'medium', 'hard'] as const) {
      let state = createGame(difficulty, 14);
      for (let hint = 0; hint < 7; hint++) state = placeHint(state, 0.5).state;

      expect(isSolved(state)).toBe(true);
      expect(completionPercent(state)).toBe(100);
      expect(new Set(state.pieces.map((piece) => piece.slot)).size).toBe(7);
      expect(placeHint(state, 0.5).id).toBeNull();
      // The placed pieces cover exactly the silhouette.
      expectNoOverlap(state.pieces.map((piece) => polygonOf(piece)));
    }
  });

  it('moves through three targets, keeping the hints that were used', () => {
    let state = createGame('easy', 14);
    const seen = new Set<string>();

    for (let target = 1; target <= TARGETS_PER_GAME; target++) {
      seen.add(JSON.stringify(state.target));
      expect(state.targetNumber).toBe(target);
      for (let hint = 0; hint < 7; hint++) state = placeHint(state, 0).state;
      state = nextTarget(state);
    }

    expect(seen.size).toBe(TARGETS_PER_GAME);
    expect(state.targetNumber).toBe(TARGETS_PER_GAME);
    expect(state.hintsUsed).toBe(TARGETS_PER_GAME * 7);
  });

  it('only moves on when the target is solved', () => {
    const state = createGame('easy', 1);

    expect(nextTarget(state)).toBe(state);
  });
});
