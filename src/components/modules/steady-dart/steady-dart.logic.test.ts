import { describe, expect, it } from 'vitest';

import {
  BOARD_CENTRE,
  distanceFromCentre,
  RING_WIDTH,
  ringPoints,
  roundWinner,
  sweepPosition,
} from './steady-dart.logic';

describe('steady-dart', () => {
  it('sweeps from one edge to the other and back', () => {
    expect(sweepPosition(0, 1000)).toBe(5);
    expect(sweepPosition(500, 1000)).toBe(95);
    expect(sweepPosition(1000, 1000)).toBe(5);
    expect(sweepPosition(250, 1000)).toBeCloseTo(50);
  });

  it('measures distance from the centre of the board', () => {
    expect(distanceFromCentre({ x: BOARD_CENTRE, y: BOARD_CENTRE })).toBe(0);
    expect(distanceFromCentre({ x: BOARD_CENTRE + 3, y: BOARD_CENTRE + 4 })).toBe(5);
  });

  it('scores 10 in the middle ring and 0 outside the board', () => {
    expect(ringPoints(0)).toBe(10);
    expect(ringPoints(RING_WIDTH * 2.5)).toBe(8);
    expect(ringPoints(100)).toBe(0);
  });

  it('gives the round to the closer dart', () => {
    expect(roundWinner(2, 7)).toBe('you');
    expect(roundWinner(7, 2)).toBe('cpu');
    expect(roundWinner(4, 4.01)).toBe('draw');
  });
});
