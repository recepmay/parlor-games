import { describe, expect, it } from 'vitest';

import { destinationPoint, haversineKm } from './geo';

describe('geo helpers', () => {
  it('measures well-known distances', () => {
    const paris = { lat: 48.8566, lng: 2.3522 };
    const london = { lat: 51.5074, lng: -0.1278 };
    const newYork = { lat: 40.7128, lng: -74.006 };

    expect(haversineKm(paris, london)).toBeGreaterThan(335);
    expect(haversineKm(paris, london)).toBeLessThan(350);
    expect(haversineKm(london, newYork)).toBeGreaterThan(5500);
    expect(haversineKm(london, newYork)).toBeLessThan(5600);
    expect(haversineKm(paris, paris)).toBe(0);
  });

  it('lands at the requested distance from the start, whatever the bearing', () => {
    const start = { lat: 10, lng: 170 };

    for (const bearing of [0, 1, 2, 3, 4, 5, 6]) {
      const end = destinationPoint(start, 1200, bearing);

      expect(haversineKm(start, end)).toBeCloseTo(1200, 0);
      expect(end.lng).toBeGreaterThanOrEqual(-180);
      expect(end.lng).toBeLessThanOrEqual(180);
    }
  });
});
