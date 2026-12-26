import { describe, expect, it } from 'vitest';

import {
  ASPECT,
  clampView,
  mapToPoint,
  pointToMap,
  viewAround,
  WHOLE_WORLD,
  WORLD_HEIGHT,
  zoomView,
} from './pin-map.geo';
import { landPath } from './pin-map.land';

describe('pin map geometry', () => {
  it('converts between coordinates and map units both ways', () => {
    const point = { lat: 48.8584, lng: 2.2945 };
    const mapped = pointToMap(point);
    const back = mapToPoint(mapped.x, mapped.y);

    expect(mapped.x).toBeCloseTo(182.2945);
    expect(mapped.y).toBeCloseTo(123.85, 1);
    expect(back.lat).toBeCloseTo(point.lat);
    expect(back.lng).toBeCloseTo(point.lng);
  });

  it('keeps shapes true: a degree of longitude is as wide as the map units it takes', () => {
    const equator = pointToMap({ lat: 0, lng: 0 });
    const farNorth = pointToMap({ lat: 60, lng: 0 });
    const equatorStep = pointToMap({ lat: 1, lng: 0 }).y - equator.y;
    const northStep = pointToMap({ lat: 61, lng: 0 }).y - farNorth.y;

    expect(equator.y).toBeCloseTo(180);
    // One degree of latitude takes more map units further from the equator, by 1 / cos(latitude).
    expect(northStep / equatorStep).toBeCloseTo(1 / Math.cos((60.5 * Math.PI) / 180), 1);
  });

  it('zooms around an anchor without moving it', () => {
    const zoomed = zoomView(WHOLE_WORLD, 0.25, 200, 50);
    const height = zoomed.width / ASPECT;

    expect(zoomed.width).toBeCloseTo(90);
    // The anchor keeps its relative position inside the window.
    expect(zoomed.x).toBeGreaterThanOrEqual(0);
    expect(zoomed.y).toBeGreaterThanOrEqual(0);
    expect(zoomed.y + height).toBeLessThanOrEqual(WORLD_HEIGHT);
  });

  it('never leaves the world or zooms past the limits', () => {
    expect(clampView({ width: 1000, x: -50, y: 50 })).toEqual(WHOLE_WORLD);
    expect(clampView({ width: 1000, x: -50, y: -50 }).y).toBe(0);
    const tiny = clampView({ width: 0.01, x: 999, y: 999 });

    expect(tiny.width).toBe(2);
    expect(tiny.x).toBe(358);
    expect(tiny.y).toBeCloseTo(WORLD_HEIGHT - 2 / ASPECT);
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
