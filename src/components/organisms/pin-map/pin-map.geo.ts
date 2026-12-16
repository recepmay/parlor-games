import type { GeometryCollection, Topology } from 'topojson-specification';

import { geoEquirectangular, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import atlas from 'world-atlas/countries-50m.json';

import type { GeoPoint } from '@/libraries/utilities/geo';

/** The map is drawn in degrees: x is longitude + 180 and y is 90 - latitude. */
export const WORLD_WIDTH = 360;
export const WORLD_HEIGHT = 180;

/** The window is wider than tall, but less extreme than the world's own 2:1, so the map is not squashed. */
export const ASPECT = 1.6;

export interface MapView {
  /** Width of the visible window in degrees of longitude. The height follows from ASPECT. */
  width: number;
  x: number;
  y: number;
}

export function viewHeight(width: number): number {
  return width / ASPECT;
}

export const WHOLE_WORLD: MapView = {
  width: WORLD_WIDTH,
  x: 0,
  y: (WORLD_HEIGHT - viewHeight(WORLD_WIDTH)) / 2,
};
export const MIN_VIEW_WIDTH = 2;

/** Keeps a view inside the world and between the minimum zoom and the whole map. */
export function clampView(view: MapView): MapView {
  const width = Math.min(WORLD_WIDTH, Math.max(MIN_VIEW_WIDTH, view.width));
  const height = viewHeight(width);
  return {
    width,
    x: Math.min(WORLD_WIDTH - width, Math.max(0, view.x)),
    // A window taller than the world is centred on it, with sea above and below.
    y:
      height >= WORLD_HEIGHT
        ? (WORLD_HEIGHT - height) / 2
        : Math.min(WORLD_HEIGHT - height, Math.max(0, view.y)),
  };
}

/** Grid spacing in degrees that suits the zoom level, so lines never get too dense or too sparse. */
export function gridStep(viewWidth: number): number {
  if (viewWidth > 160) return 30;
  if (viewWidth > 80) return 10;
  if (viewWidth > 30) return 5;
  if (viewWidth > 10) return 1;
  return 0.5;
}

export function mapToPoint(x: number, y: number): GeoPoint {
  return { lat: 90 - y, lng: x - 180 };
}

export function pointToMap(point: GeoPoint): { x: number; y: number } {
  return { x: point.lng + 180, y: 90 - point.lat };
}

/** A view that shows every point with some margin around them. */
export function viewAround(points: readonly GeoPoint[]): MapView {
  if (points.length === 0) return WHOLE_WORLD;
  const mapped = points.map(pointToMap);
  const longitudes = mapped.map((point) => point.x);
  const latitudes = mapped.map((point) => point.y);
  const spanX = Math.max(...longitudes) - Math.min(...longitudes);
  const spanY = Math.max(...latitudes) - Math.min(...latitudes);
  const width = Math.max(MIN_VIEW_WIDTH * 4, spanX * 1.5, spanY * ASPECT * 1.5);
  const centreX = (Math.max(...longitudes) + Math.min(...longitudes)) / 2;
  const centreY = (Math.max(...latitudes) + Math.min(...latitudes)) / 2;
  return clampView({ width, x: centreX - width / 2, y: centreY - viewHeight(width) / 2 });
}

/** Zooms by `factor` (above 1 zooms out) while keeping the map position under (anchorX, anchorY) fixed. */
export function zoomView(view: MapView, factor: number, anchorX: number, anchorY: number): MapView {
  const width = Math.min(WORLD_WIDTH, Math.max(MIN_VIEW_WIDTH, view.width * factor));
  const ratio = width / view.width;
  return clampView({
    width,
    x: anchorX - (anchorX - view.x) * ratio,
    y: anchorY - (anchorY - view.y) * ratio,
  });
}

let cachedLandPath: null | string = null;

/** Country outlines as one SVG path in map units. Built once, because the 50 m atlas is big. */
export function landPath(): string {
  if (cachedLandPath) return cachedLandPath;
  const topology = atlas as unknown as Topology;
  const countries = feature(topology, topology.objects.countries as GeometryCollection);
  const projection = geoEquirectangular()
    .scale(180 / Math.PI)
    .translate([WORLD_WIDTH / 2, WORLD_HEIGHT / 2]);
  const path = geoPath(projection);
  cachedLandPath = countries.features.map((country) => path(country) ?? '').join('');
  return cachedLandPath;
}
