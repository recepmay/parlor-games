import type { GeometryCollection, Topology } from 'topojson-specification';

import { geoMercator, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import atlas from 'world-atlas/countries-50m.json';

import { WORLD_HEIGHT, WORLD_WIDTH } from './pin-map.geo';

let cachedLandPath: null | string = null;

/**
 * Country outlines as one SVG path in map units. Built once, because the 50 m atlas is big. For the
 * same reason this file is only loaded by the map itself, after the rest of the game is on the screen.
 */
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
