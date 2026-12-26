import { describe, expect, it } from 'vitest';

import type { Shape } from './spot-the-difference.logic';

import { polygonPoints } from './spot-the-difference.geometry';

const shape = (kind: Shape['kind'], rotation = 0): Shape => ({
  colour: 0,
  id: 1,
  kind,
  radius: 10,
  rotation,
  x: 50,
  y: 50,
});

describe('polygonPoints', () => {
  it('draws a triangle with three corners and a star with ten', () => {
    expect(polygonPoints(shape('triangle'))?.split(' ')).toHaveLength(3);
    expect(polygonPoints(shape('star'))?.split(' ')).toHaveLength(10);
  });

  it('points the first corner straight up, and turns with the rotation', () => {
    expect(polygonPoints(shape('triangle'))?.split(' ')[0]).toBe('50.00,40.00');
    expect(polygonPoints(shape('triangle', 90))?.split(' ')[0]).toBe('60.00,50.00');
  });

  it('has nothing to list for shapes without corners to place', () => {
    expect(polygonPoints(shape('circle'))).toBeNull();
    expect(polygonPoints(shape('square'))).toBeNull();
    expect(polygonPoints(shape('ring'))).toBeNull();
  });
});
