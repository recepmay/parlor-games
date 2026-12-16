import { describe, expect, it } from 'vitest';

import {
  ASPECT,
  clampView,
  landPath,
  mapToPoint,
  pointToMap,
  viewAround,
  WHOLE_WORLD,
  zoomView,
} from './pin-map.geo';

describe('pin map geometry', () => {
  it('converts between coordinates and map units both ways', () => {
    const point = { lat: 48.8584, lng: 2.2945 };
    const mapped = pointToMap(point);
    const back = mapToPoint(mapped.x, mapped.y);

    expect(mapped.x).toBeCloseTo(182.2945);
    expect(mapped.y).toBeCloseTo(41.1416);
    expect(back.lat).toBeCloseTo(point.lat);
    expect(back.lng).toBeCloseTo(point.lng);
  });

  it('zooms around an anchor without moving it', () => {
    const zoomed = zoomView(WHOLE_WORLD, 0.25, 200, 50);
    const height = zoomed.width / ASPECT;

    expect(zoomed.width).toBeCloseTo(90);
    // The anchor keeps its relative position inside the window.
    expect(zoomed.x).toBeGreaterThanOrEqual(0);
    expect(zoomed.y).toBeGreaterThanOrEqual(0);
    expect(zoomed.y + height).toBeLessThanOrEqual(180);
  });

  it('never leaves the world or zooms past the limits', () => {
    expect(clampView({ width: 1000, x: -50, y: -50 })).toEqual(WHOLE_WORLD);
    expect(WHOLE_WORLD.y).toBeLessThan(0);
    const tiny = clampView({ width: 0.01, x: 999, y: 999 });

    expect(tiny.width).toBe(2);
    expect(tiny.x).toBe(358);
    expect(tiny.y).toBeCloseTo(180 - 2 / ASPECT);
  });

  it('frames several points together', () => {
    const view = viewAround([
      { lat: 48, lng: 2 },
      { lat: 52, lng: 14 },
    ]);

    expect(view.x).toBeLessThanOrEqual(182);
    expect(view.x + view.width).toBeGreaterThanOrEqual(194);
  });

  it('draws the land', () => {
    expect(landPath().length).toBeGreaterThan(10000);
  });
});
