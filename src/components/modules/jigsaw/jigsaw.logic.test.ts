import { describe, expect, it } from 'vitest';

import { randomFromSeed } from '@/libraries/utilities/game/seeded-random';

import { generatePicture, pictureUrl } from './jigsaw.image';
import {
  areaSize,
  clampPosition,
  completionPercent,
  createPuzzle,
  dropPiece,
  GRIDS,
  isComplete,
  isNearPlace,
  movePiece,
  moveTray,
  placedCount,
  placeHint,
  SNAP_DISTANCE,
  trayDepth,
} from './jigsaw.logic';

const puzzle = (difficulty: keyof typeof GRIDS = 'easy', seed = 3) =>
  createPuzzle(GRIDS[difficulty], randomFromSeed(seed));

describe('a new puzzle', () => {
  it('has one piece for every cell of the grid, each with its own place', () => {
    for (const difficulty of ['easy', 'medium', 'hard'] as const) {
      const state = puzzle(difficulty);
      const places = state.pieces.map((piece) => `${piece.column},${piece.row}`);

      expect(state.pieces).toHaveLength(GRIDS[difficulty].columns * GRIDS[difficulty].rows);
      expect(new Set(places).size).toBe(state.pieces.length);
      expect(new Set(state.pieceOrder).size).toBe(state.pieces.length);
    }
  });

  it('gets harder with more pieces', () => {
    expect(puzzle('easy').pieces.length).toBeLessThan(puzzle('medium').pieces.length);
    expect(puzzle('medium').pieces.length).toBeLessThan(puzzle('hard').pieces.length);
  });

  it('scatters every piece in the tray below the picture, loose and inside the play area', () => {
    for (const difficulty of ['easy', 'medium', 'hard'] as const) {
      const state = puzzle(difficulty, 8);

      for (const piece of state.pieces) {
        expect(piece.isPlaced).toBe(false);
        expect(piece.y).toBeGreaterThanOrEqual(state.rows);
        expect(piece.y + 1).toBeLessThanOrEqual(areaSize(state, 'below').height);
        expect(piece.x).toBeGreaterThanOrEqual(0);
        expect(piece.x + 1).toBeLessThanOrEqual(state.columns);
      }
    }
  });

  it('starts at nought percent, and is different every time', () => {
    expect(completionPercent(puzzle())).toBe(0);
    expect(puzzle('easy', 1).pieces.map((piece) => piece.x)).not.toEqual(
      puzzle('easy', 2).pieces.map((piece) => piece.x)
    );
  });

  it('lays the pieces out so that every one of them can be seen and picked up', () => {
    for (const difficulty of ['easy', 'medium', 'hard'] as const) {
      const { pieces } = puzzle(difficulty, 8);

      for (const piece of pieces) {
        for (const other of pieces) {
          if (other.id === piece.id) continue;
          const isClear = Math.abs(piece.x - other.x) > 0.4 || Math.abs(piece.y - other.y) > 0.4;
          expect(isClear, `${difficulty}: ${piece.id} and ${other.id}`).toBe(true);
        }
      }
    }
  });

  it('keeps the tray lower than the picture, so that both fit on a phone', () => {
    expect(trayDepth(GRIDS.medium)).toBeLessThan(GRIDS.medium.rows);
  });
});

describe('moving pieces', () => {
  it('moves a piece, keeps it inside the area and puts it on top of the heap', () => {
    const state = movePiece(puzzle(), 2, -5, 99);
    const moved = state.pieces.find((piece) => piece.id === 2);

    expect(moved?.x).toBe(0);
    expect(moved?.y).toBe(areaSize(state, 'below').height - 1);
    expect(state.pieceOrder.at(-1)).toBe(2);
    expect(state.pieceOrder).toHaveLength(9);
  });

  it('clamps positions', () => {
    expect(clampPosition({ ...GRIDS.easy, tray: 'below' }, 10, 10)).toEqual({
      x: 2,
      y: areaSize(GRIDS.easy, 'below').height - 1,
    });
  });

  it('ignores a piece that does not exist', () => {
    const state = puzzle();

    expect(movePiece(state, 99, 1, 1)).toBe(state);
  });
});

describe('dropping pieces', () => {
  it('snaps a piece into its place when it is dropped close enough, and then locks it', () => {
    let state = puzzle();
    const target = state.pieces.find((piece) => piece.id === 4);
    state = movePiece(
      state,
      4,
      (target?.column ?? 0) + SNAP_DISTANCE * 0.5,
      (target?.row ?? 0) - SNAP_DISTANCE * 0.5
    );
    const dropped = dropPiece(state, 4);
    const piece = dropped.state.pieces.find((entry) => entry.id === 4);

    expect(dropped.snapped).toBe(true);
    expect(piece).toMatchObject({ isPlaced: true, x: 1, y: 1 });
    expect(movePiece(dropped.state, 4, 0, 0)).toBe(dropped.state);
  });

  it('leaves a piece that is too far away where it is', () => {
    let state = puzzle();
    state = movePiece(state, 4, 1 + SNAP_DISTANCE * 1.5, 1);
    const dropped = dropPiece(state, 4);

    expect(dropped.snapped).toBe(false);
    expect(dropped.state).toBe(state);
  });

  it('does not accept a piece in the wrong place, even next to the right one', () => {
    let state = puzzle();
    state = movePiece(state, 0, 1, 1);

    expect(isNearPlace(state.pieces[0] as (typeof state.pieces)[number])).toBe(false);
    expect(dropPiece(state, 0).snapped).toBe(false);
  });

  it('keeps placed pieces under the loose ones', () => {
    let state = movePiece(puzzle(), 4, 1, 1);
    state = dropPiece(state, 4).state;

    expect(state.pieceOrder[0]).toBe(4);
  });
});

describe('completion', () => {
  it('counts placed pieces as a percentage, and is complete when all are placed', () => {
    let state = puzzle();
    expect(isComplete(state)).toBe(false);

    for (const piece of state.pieces) {
      state = dropPiece(movePiece(state, piece.id, piece.column, piece.row), piece.id).state;
      expect(placedCount(state)).toBe(piece.id + 1);
    }

    expect(completionPercent(state)).toBe(100);
    expect(isComplete(state)).toBe(true);
  });

  it('rounds the percentage', () => {
    let state = puzzle();
    state = dropPiece(movePiece(state, 0, 0, 0), 0).state;

    expect(completionPercent(state)).toBe(11);
  });
});

describe('hints', () => {
  it('place a loose piece, count as a hint, and finish the puzzle if used enough times', () => {
    let state = puzzle();

    for (let hint = 1; hint <= 9; hint++) {
      const result = placeHint(state, 0.5);
      expect(result.id).not.toBeNull();
      state = result.state;
      expect(state.hintsUsed).toBe(hint);
      expect(placedCount(state)).toBe(hint);
    }

    expect(isComplete(state)).toBe(true);
    expect(placeHint(state, 0.5).id).toBeNull();
  });
});

describe('the picture', () => {
  it('is an SVG drawn on the spot, and loaded from nowhere', () => {
    const svg = generatePicture(randomFromSeed(5));

    expect(svg.startsWith('<svg')).toBe(true);
    expect(svg.endsWith('</svg>')).toBe(true);
    expect(svg).not.toMatch(/https?:\/\/(?!www\.w3\.org)/);
    expect(svg).not.toContain('href');
  });

  it('is different for different seeds, and the same for the same seed', () => {
    expect(generatePicture(randomFromSeed(5))).toBe(generatePicture(randomFromSeed(5)));
    expect(generatePicture(randomFromSeed(5))).not.toBe(generatePicture(randomFromSeed(6)));
  });

  it('can be used as a background', () => {
    expect(pictureUrl('<svg/>').startsWith('data:image/svg+xml')).toBe(true);
  });
});

describe('moveTray', () => {
  it('lays the loose pieces beside the picture, inside the play area', () => {
    const grid = GRIDS.medium;
    const wide = createPuzzle(grid, () => 0.7, 'beside');
    const { height, width } = areaSize(grid, 'beside');

    expect(width).toBeGreaterThan(height);

    for (const piece of wide.pieces) {
      expect(piece.x).toBeGreaterThanOrEqual(grid.columns);
      expect(piece.x).toBeLessThanOrEqual(width - 1);
      expect(piece.y).toBeLessThanOrEqual(height - 1);
    }
  });

  it('leaves placed pieces where they are when the screen turns', () => {
    const { id, state } = placeHint(
      createPuzzle(GRIDS.easy, () => 0.5),
      0.5
    );

    const placed = moveTray(state, 'beside').pieces.find((piece) => piece.id === id);

    expect(placed).toMatchObject({ isPlaced: true, x: placed?.column, y: placed?.row });
  });
});
