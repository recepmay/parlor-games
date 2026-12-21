import type { GeometryCollection, Topology } from 'topojson-specification';

import { geoMercator, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import atlas from 'world-atlas/countries-50m.json';

import type { GeoPoint } from '@/libraries/utilities/geo';

/**
 * The map uses the Mercator projection, like web maps, so countries keep their real shapes. It is
 * drawn in degrees of longitude: x is longitude + 180, and y counts down from the top of the
 * square world, which Mercator cuts off at about 85 degrees north and south.
 */
export const WORLD_WIDTH = 360;
export const WORLD_HEIGHT = 360;

/** The window is wider than tall, to fit the space the map is given. */
export const ASPECT = 1.6;

/** The latitude where the square Mercator world ends. */
const MAXIMUM_LATITUDE = 85.0511;
const RADIANS_PER_DEGREE = Math.PI / 180;

export interface MapView {
  /** Width of the visible window in degrees of longitude. The height follows from ASPECT. */
  width: number;
  x: number;
  y: number;
}

export function viewHeight(width: number): number {
  return width / ASPECT;
}

/** All of the world's longitudes, from about 78 degrees north to 68 degrees south, where the land is. */
export const WHOLE_WORLD: MapView = {
  width: WORLD_WIDTH,
  x: 0,
  y: 50,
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
  const stretched = (WORLD_HEIGHT / 2 - y) * RADIANS_PER_DEGREE;
  const lat = (2 * Math.atan(Math.exp(stretched)) - Math.PI / 2) / RADIANS_PER_DEGREE;
  return { lat, lng: x - 180 };
}

export function pointToMap(point: GeoPoint): { x: number; y: number } {
  const lat = Math.min(MAXIMUM_LATITUDE, Math.max(-MAXIMUM_LATITUDE, point.lat));
  const stretched = Math.log(Math.tan(Math.PI / 4 + (lat * RADIANS_PER_DEGREE) / 2));
  return { x: point.lng + 180, y: WORLD_HEIGHT / 2 - stretched / RADIANS_PER_DEGREE };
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
  const projection = geoMercator()
    .scale(180 / Math.PI)
    .translate([WORLD_WIDTH / 2, WORLD_HEIGHT / 2]);
  const path = geoPath(projection);
  cachedLandPath = countries.features.map((country) => path(country) ?? '').join('');
  return cachedLandPath;
}
