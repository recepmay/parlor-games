import { describe, expect, it } from 'vitest';

import { circleHitsRectangle, clamp, rectanglesOverlap } from './collision';

const BOX = { height: 20, width: 40, x: 10, y: 10 };

describe('circleHitsRectangle', () => {
  it('hits when the centre is inside', () => {
    expect(circleHitsRectangle(30, 20, 2, BOX)).toBe(true);
  });

  it('hits when only the edge of the circle reaches the side', () => {
    expect(circleHitsRectangle(55, 20, 5, BOX)).toBe(true);
    expect(circleHitsRectangle(56, 20, 5, BOX)).toBe(false);
  });

  it('measures the corner by distance, not by the bounding square', () => {
    // The circle's square touches the corner, but the circle itself does not.
    expect(circleHitsRectangle(54, 34, 5, BOX)).toBe(false);
    expect(circleHitsRectangle(53, 33, 5, BOX)).toBe(true);
  });
});

describe('rectanglesOverlap', () => {
  it('detects shared area', () => {
    expect(rectanglesOverlap(BOX, { height: 10, width: 10, x: 45, y: 25 })).toBe(true);
  });

  it('does not count rectangles that only touch', () => {
    expect(rectanglesOverlap(BOX, { height: 10, width: 10, x: 50, y: 10 })).toBe(false);
    expect(rectanglesOverlap(BOX, { height: 10, width: 10, x: 10, y: 30 })).toBe(false);
  });

  it('detects one rectangle inside another', () => {
    expect(rectanglesOverlap(BOX, { height: 2, width: 2, x: 20, y: 15 })).toBe(true);
  });
});

describe('clamp', () => {
  it('keeps a value inside the range', () => {
    expect(clamp(5, 0, 10)).toBe(5);
    expect(clamp(-3, 0, 10)).toBe(0);
    expect(clamp(99, 0, 10)).toBe(10);
  });
});
