import { describe, expect, it } from 'vitest';

import { LEVELS } from './traffic-jam.levels';
import {
  cellsOf,
  createLevel,
  freeCells,
  isSolved,
  isTarget,
  parseBoard,
  SIZE,
  slideVehicle,
  solve,
  type Vehicle,
} from './traffic-jam.logic';

const SOLVE_ALL_TIMEOUT_MS = 60_000;

const TARGET_AT_START = parseBoard(
  ['......', '......', 'TT....', '......', '......', '......'].join('')
);

const withTargetAt = (column: number, others: Vehicle[] = []): Vehicle[] => [
  { column, id: 'target', length: 2, orientation: 'horizontal', row: 2 },
  ...others,
];

describe('parseBoard', () => {
  it('reads cars, their length and their direction', () => {
    const vehicles = parseBoard(
      ['A.....', 'A.TT..', 'A.....', '.BBB..', '......', '......'].join('')
    );

    expect(vehicles.find(isTarget)).toMatchObject({
      column: 2,
      length: 2,
      orientation: 'horizontal',
      row: 1,
    });
    expect(vehicles.find((vehicle) => vehicle.id === 'A')).toMatchObject({
      length: 3,
      orientation: 'vertical',
      row: 0,
    });
    expect(vehicles.find((vehicle) => vehicle.id === 'B')).toMatchObject({
      column: 1,
      length: 3,
      orientation: 'horizontal',
    });
  });

  it('lists the target car first', () => {
    expect(
      parseBoard(['A.....', 'A.TT..', '......', '......', '......', '......'].join(''))[0]?.id
    ).toBe('target');
  });
});

describe('sliding', () => {
  it('slides a free car along its line', () => {
    const next = slideVehicle(TARGET_AT_START, 'target', 3);

    expect(next?.find(isTarget)?.column).toBe(3);
  });

  it('rejects a slide into a wall or into another car', () => {
    const blocked = withTargetAt(0, [
      { column: 3, id: 'A', length: 2, orientation: 'vertical', row: 1 },
    ]);

    expect(slideVehicle(TARGET_AT_START, 'target', 5)).toBeNull();
    expect(slideVehicle(TARGET_AT_START, 'target', -1)).toBeNull();
    expect(slideVehicle(blocked, 'target', 2)).toBeNull();
    expect(slideVehicle(blocked, 'target', 1)).not.toBeNull();
  });

  it('rejects a zero or fractional slide', () => {
    expect(slideVehicle(TARGET_AT_START, 'target', 0)).toBeNull();
    expect(slideVehicle(TARGET_AT_START, 'target', 1.5)).toBeNull();
  });

  it('counts the free cells in each direction', () => {
    const vehicles = withTargetAt(1, [
      { column: 4, id: 'A', length: 2, orientation: 'vertical', row: 1 },
    ]);

    expect(freeCells(vehicles, 'target', -1)).toBe(1);
    expect(freeCells(vehicles, 'target', 1)).toBe(1);
    expect(freeCells(vehicles, 'missing', 1)).toBe(0);
  });
});

describe('solving', () => {
  it('is solved when the target reaches the right edge', () => {
    expect(isSolved(withTargetAt(SIZE - 2))).toBe(true);
    expect(isSolved(withTargetAt(SIZE - 3))).toBe(false);
  });

  it('needs no slides for an open road beyond a solved board and one for an open row', () => {
    expect(solve(withTargetAt(SIZE - 2))).toEqual([]);
    expect(solve(TARGET_AT_START)).toEqual([{ id: 'target', steps: 4 }]);
  });

  it('moves a blocking car out of the way first', () => {
    const vehicles = withTargetAt(0, [
      { column: 3, id: 'A', length: 3, orientation: 'vertical', row: 1 },
    ]);

    const solution = solve(vehicles);

    expect(solution).toHaveLength(2);
    expect(solution?.[0]?.id).toBe('A');
  });

  it('returns null when the road is blocked for good', () => {
    const walled = withTargetAt(0, [
      { column: 3, id: 'A', length: 3, orientation: 'vertical', row: 0 },
      { column: 3, id: 'B', length: 3, orientation: 'vertical', row: 3 },
    ]);

    expect(solve(walled)).toBeNull();
  });
});

describe('levels', () => {
  const difficulties = ['easy', 'medium', 'hard'] as const;

  it.each(difficulties)(
    'has well-formed %s boards that really are solvable',
    (difficulty) => {
      expect(LEVELS[difficulty].length).toBeGreaterThanOrEqual(10);
      for (const { board, minimumSlides } of LEVELS[difficulty]) {
        expect(board).toHaveLength(SIZE * SIZE);
        const vehicles = parseBoard(board);
        const cells = vehicles.flatMap((vehicle) => cellsOf(vehicle));
        expect(new Set(cells).size).toBe(cells.length);
        expect(isSolved(vehicles)).toBe(false);
        expect(solve(vehicles)).toHaveLength(minimumSlides);
      }
    },
    SOLVE_ALL_TIMEOUT_MS
  );

  it('gets harder with the difficulty', () => {
    const shortest = (difficulty: (typeof difficulties)[number]) =>
      Math.min(...LEVELS[difficulty].map(({ minimumSlides }) => minimumSlides));

    expect(shortest('medium')).toBeGreaterThan(
      Math.max(...LEVELS.easy.map(({ minimumSlides }) => minimumSlides)) - 4
    );
    expect(shortest('hard')).toBeGreaterThan(shortest('easy'));
    expect(shortest('hard')).toBeGreaterThanOrEqual(14);
    expect(shortest('medium')).toBeGreaterThanOrEqual(9);
  });

  it.each(difficulties)('creates a playable %s level', (difficulty) => {
    const level = createLevel(difficulty);

    expect(isSolved(level.vehicles)).toBe(false);
    expect(solve(level.vehicles)).toHaveLength(level.minimumSlides);
  });
});
