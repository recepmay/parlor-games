import type { GeometryCollection, Topology } from 'topojson-specification';

import { geoMercator, geoNaturalEarth1, geoPath, type GeoProjection } from 'd3-geo';
import { feature } from 'topojson-client';
import atlas from 'world-atlas/countries-110m.json';

import { COUNTRIES, type Region } from '@/libraries/constants/game-data/countries';

import type { MapData, MapRegion, MapSetId } from './map-hunt.geo';

const WIDTH = 800;
const HEIGHT = 520;
const PADDING = 8;

interface WorldSetConfig {
  /** [west, south, east, north] */
  bounds: readonly [number, number, number, number];
  /** Smaller countries are drawn but never asked about: they would be too small to click. */
  minArea: number;
  projection: 'mercator' | 'naturalEarth';
  region: null | Region;
}

const WORLD_SETS: Record<Exclude<MapSetId, 'turkey' | 'usa'>, WorldSetConfig> = {
  africa: { bounds: [-20, -36, 53, 38], minArea: 9000, projection: 'mercator', region: 'Africa' },
  americas: {
    bounds: [-170, -56, -30, 72],
    minArea: 12000,
    projection: 'mercator',
    region: 'Americas',
  },
  asia: { bounds: [25, -11, 150, 56], minArea: 12000, projection: 'mercator', region: 'Asia' },
  europe: { bounds: [-25, 34, 45, 72], minArea: 10000, projection: 'mercator', region: 'Europe' },
  world: { bounds: [-180, -58, 180, 84], minArea: 60000, projection: 'naturalEarth', region: null },
};

const topology = atlas as unknown as Topology;

const countryShapes = feature(
  topology,
  topology.objects.countries as GeometryCollection<{ name: string }>
).features;

const byNumeric = new Map(COUNTRIES.map((country) => [country.numeric, country]));

function projectionFor(config: WorldSetConfig): GeoProjection {
  const [west, south, east, north] = config.bounds;
  const projection = config.projection === 'mercator' ? geoMercator() : geoNaturalEarth1();

  return projection.fitExtent(
    [
      [PADDING, PADDING],
      [WIDTH - PADDING, HEIGHT - PADDING],
    ],
    {
      coordinates: [
        [west, south],
        [east, north],
        [west, north],
        [east, south],
      ],
      type: 'MultiPoint',
    }
  );
}

const inside = (lat: number, lng: number, [west, south, east, north]: WorldSetConfig['bounds']) =>
  lng >= west && lng <= east && lat >= south && lat <= north;

export function buildWorldSet(id: Exclude<MapSetId, 'turkey' | 'usa'>): MapData {
  const config = WORLD_SETS[id];
  const path = geoPath(projectionFor(config));
  const regions: MapRegion[] = [];

  for (const shape of countryShapes) {
    const distance = path(shape);
    if (!distance) continue;
    const country = byNumeric.get(String(shape.id));

    const target = Boolean(
      country &&
      (config.region === null || country.region === config.region) &&
      country.area >= config.minArea &&
      inside(country.lat, country.lng, config.bounds)
    );

    // Some 110m shapes (Kosovo, Somaliland, ...) have no numeric id, so fall back to the unique name.
    regions.push({
      id: country?.code ?? `x${String(shape.id ?? shape.properties.name)}`,
      name: country?.name ?? shape.properties.name,
      path: distance,
      target,
    });
  }

  // Context first, targets last, so targets sit on top and receive the pointer.
  regions.sort(
    (firstMapRegion, secondMapRegion) =>
      Number(firstMapRegion.target) - Number(secondMapRegion.target)
  );

  return { regions, viewBox: `0 0 ${WIDTH} ${HEIGHT}` };
}
