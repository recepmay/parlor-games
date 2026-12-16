import { describe, expect, it } from 'vitest';

import { FIELD_WIDTH, initialFloor, landFloor, START_WIDTH, sweepLeft } from './tower-stack.logic';

describe('tower stack', () => {
  it('starts with a centred floor', () => {
    const floor = initialFloor();

    expect(floor.width).toBe(START_WIDTH);
    expect(floor.left + floor.width / 2).toBe(FIELD_WIDTH / 2);
  });

  it('sweeps wall to wall and back', () => {
    expect(sweepLeft(0, 1000, 40)).toBe(0);
    expect(sweepLeft(500, 1000, 40)).toBe(60);
    expect(sweepLeft(1000, 1000, 40)).toBe(0);
  });

  it('trims the overhang of an imperfect drop', () => {
    const below = { left: 30, width: 40 };

    expect(landFloor(below, { left: 40, width: 40 })).toEqual({ left: 40, width: 30 });
    expect(landFloor(below, { left: 20, width: 40 })).toEqual({ left: 30, width: 30 });
  });

  it('keeps the full width for a near-perfect drop', () => {
    const below = { left: 30, width: 40 };

    expect(landFloor(below, { left: 30.8, width: 40 })).toEqual(below);
  });

  it('collapses when the floor misses the tower', () => {
    expect(landFloor({ left: 10, width: 20 }, { left: 60, width: 20 })).toBeNull();
  });
});
