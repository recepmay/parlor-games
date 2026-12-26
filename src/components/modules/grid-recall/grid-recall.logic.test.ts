import { describe, expect, it } from 'vitest';

import {
  buildLevel,
  cellCount,
  DEFAULT_SETUP,
  DENSITIES,
  GRID_SIZES,
  iconAt,
  isRecallCorrect,
  levelSizes,
  PIC_ICONS,
  type Setup,
} from './grid-recall.logic';

const everySetup: Setup[] = GRID_SIZES.flatMap((gridSize) =>
  DENSITIES.map((density) => ({ density, gridSize }))
);

describe('memory grid rules', () => {
  it('keeps the original 4x4 game: levels of 3 to 8 icons', () => {
    expect(levelSizes(DEFAULT_SETUP)).toEqual([3, 4, 5, 6, 7, 8]);
  });

  it.each(everySetup)(
    'builds playable levels for $gridSize x $gridSize with $density icons',
    (setup) => {
      const sizes = levelSizes(setup);
      expect(sizes.length).toBeGreaterThan(0);
      sizes.forEach((size, index) => {
        const level = buildLevel(setup, index);
        expect(level.placements).toHaveLength(size);
        expect(size).toBeLessThan(cellCount(setup.gridSize));
        expect(size).toBeLessThanOrEqual(PIC_ICONS.length);
        expect(new Set(level.placements.map((placement) => placement.cell)).size).toBe(size);
        expect(new Set(level.placements.map((placement) => placement.icon)).size).toBe(size);
        level.placements.forEach((placement) =>
          expect(placement.cell).toBeLessThan(cellCount(setup.gridSize))
        );
      });
    }
  );

  it('shows more icons for denser settings and for bigger grids', () => {
    const first = (setup: Setup) => levelSizes(setup)[0] as number;
    expect(first({ density: 'few', gridSize: 4 })).toBeLessThan(
      first({ density: 'many', gridSize: 4 })
    );
    expect(Math.max(...levelSizes({ density: 'normal', gridSize: 6 }))).toBeGreaterThanOrEqual(
      Math.max(...levelSizes({ density: 'normal', gridSize: 3 }))
    );
  });

  it('asks about every icon exactly once', () => {
    const level = buildLevel(DEFAULT_SETUP, 5);
    expect([...level.askOrder].sort()).toEqual(
      level.placements.map((placement) => placement.icon).sort()
    );
  });

  it('accepts only the cell that holds the asked icon', () => {
    const level = buildLevel(DEFAULT_SETUP, 2);
    const [first, second] = level.placements;
    expect(first && second).toBeTruthy();
    if (!first || !second) return;
    expect(isRecallCorrect(level, first.icon, first.cell)).toBe(true);
    expect(isRecallCorrect(level, first.icon, second.cell)).toBe(false);

    const empty = Array.from({ length: cellCount(4) }, (_, index) => index).find(
      (cell) => iconAt(level, cell) === undefined
    );

    expect(empty).toBeDefined();
    expect(isRecallCorrect(level, first.icon, empty as number)).toBe(false);
  });

  it('rejects unknown levels', () => {
    expect(() => buildLevel(DEFAULT_SETUP, 99)).toThrow();
  });
});
