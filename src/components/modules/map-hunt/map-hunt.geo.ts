import type { GeometryCollection, Topology } from 'topojson-specification';

import { geoMercator, geoNaturalEarth1, geoPath, type GeoProjection } from 'd3-geo';
import { feature } from 'topojson-client';
import statesAtlas from 'us-atlas/states-albers-10m.json';
import atlas from 'world-atlas/countries-110m.json';

import type { Level } from '@/types/game';

import { COUNTRIES, type Region, tierOf } from '@/libraries/constants/countries';
import provinces from '@/libraries/constants/turkey-provinces.json';
import { sampleForLevel } from '@/libraries/utilities/levels';

export const MAP_SET_IDS = [
  'turkey',
  'usa',
  'europe',
  'asia',
  'africa',
  'americas',
  'world',
] as const;
export interface MapData {
  regions: MapRegion[];
  viewBox: string;
}

export interface MapRegion {
  id: string;
  /** How well known the region is. Sets of countries leave this out and use the country tiers. */
  level?: Level;
  name: string;
  path: string;
  /** Targets can be asked about and clicked; the rest is drawn for context only. */
  target: boolean;
}

export type MapSetId = (typeof MAP_SET_IDS)[number];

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

/** The provinces by how well people can place them on the map, by plate code. All others are medium. */
const PROVINCE_LEVELS: readonly { level: Level; plates: readonly number[] }[] = [
  { level: 'veryEasy', plates: [1, 6, 7, 16, 34, 35, 42, 61] },
  {
    level: 'easy',
    plates: [9, 10, 17, 20, 21, 22, 25, 26, 27, 31, 33, 38, 41, 48, 52, 55, 65],
  },
  { level: 'hard', plates: [2, 4, 8, 11, 15, 18, 40, 49, 50, 51, 56, 68, 70, 71, 72, 74, 78, 80] },
  { level: 'veryHard', plates: [12, 13, 29, 30, 62, 69, 73, 75, 76, 79] },
];

const levelOfProvince = (plate: number): Level =>
  PROVINCE_LEVELS.find((entry) => entry.plates.includes(plate))?.level ?? 'medium';

function buildTurkey(): MapData {
  return {
    regions: provinces.provinces.map((point) => ({
      id: point.id,
      level: levelOfProvince(point.plate),
      name: point.name,
      path: point.path,
      target: true,
    })),
    viewBox: provinces.viewBox.join(' '),
  };
}

function buildWorldSet(id: Exclude<MapSetId, 'turkey' | 'usa'>): MapData {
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

/** The fifty states by how familiar they are: the other entries in the atlas (DC, territories) are left out. */
const STATE_LEVELS: Record<string, Level> = {
  Alabama: 'medium',
  Alaska: 'veryEasy',
  Arizona: 'easy',
  Arkansas: 'hard',
  California: 'veryEasy',
  Colorado: 'easy',
  Connecticut: 'veryHard',
  Delaware: 'veryHard',
  Florida: 'veryEasy',
  Georgia: 'easy',
  Hawaii: 'veryEasy',
  Idaho: 'medium',
  Illinois: 'easy',
  Indiana: 'medium',
  Iowa: 'medium',
  Kansas: 'medium',
  Kentucky: 'medium',
  Louisiana: 'easy',
  Maine: 'medium',
  Maryland: 'veryHard',
  Massachusetts: 'easy',
  Michigan: 'easy',
  Minnesota: 'medium',
  Mississippi: 'hard',
  Missouri: 'medium',
  Montana: 'medium',
  Nebraska: 'hard',
  Nevada: 'easy',
  'New Hampshire': 'veryHard',
  'New Jersey': 'hard',
  'New Mexico': 'medium',
  'New York': 'veryEasy',
  'North Carolina': 'medium',
  'North Dakota': 'hard',
  Ohio: 'easy',
  Oklahoma: 'hard',
  Oregon: 'easy',
  Pennsylvania: 'easy',
  'Rhode Island': 'veryHard',
  'South Carolina': 'medium',
  'South Dakota': 'hard',
  Tennessee: 'medium',
  Texas: 'veryEasy',
  Utah: 'easy',
  Vermont: 'veryHard',
  Virginia: 'medium',
  Washington: 'easy',
  'West Virginia': 'hard',
  Wisconsin: 'medium',
  Wyoming: 'medium',
};

function buildUsa(): MapData {
  const states = statesAtlas as unknown as Topology;
  const shapes = feature(states, states.objects.states as GeometryCollection<{ name: string }>);
  // The atlas is already projected (Albers, with Alaska and Hawaii moved below the mainland).
  const path = geoPath();
  const regions: MapRegion[] = [];
  for (const shape of shapes.features) {
    const distance = path(shape);
    const level = STATE_LEVELS[shape.properties.name];
    if (!distance) continue;
    regions.push({
      id: `us-${shape.properties.name.toLowerCase().replaceAll(' ', '-')}`,
      level,
      name: shape.properties.name,
      path: distance,
      target: level !== undefined,
    });
  }
  regions.sort(
    (firstMapRegion, secondMapRegion) =>
      Number(firstMapRegion.target) - Number(secondMapRegion.target)
  );
  return { regions, viewBox: '0 0 975 610' };
}

const cache = new Map<MapSetId, MapData>();

/** Geometry for a map set. Built once per set and cached; it is a few hundred paths at most. */
export function getMapData(id: MapSetId): MapData {
  let data = cache.get(id);
  if (!data) {
    if (id === 'turkey') data = buildTurkey();
    else if (id === 'usa') data = buildUsa();
    else data = buildWorldSet(id);
    cache.set(id, data);
  }
  return data;
}

/**
 * The regions to ask about. Very easy asks for the best known, very hard for the most obscure. A small
 * set may not have enough of one level, so the nearest levels fill in.
 */
export function pickTargets(data: MapData, count: number, level: Level): MapRegion[] {
  const leveled = targetsOf(data).map((mapRegion) => ({
    level: mapRegion.level ?? tierOf(mapRegion.id) ?? 'medium',
    mapRegion,
  }));
  return sampleForLevel(leveled, count, level, {
    keyOf: (entry) => entry.mapRegion.id,
    scope: 'map-hunt',
  }).map((entry) => entry.mapRegion);
}

export const targetsOf = (data: MapData): MapRegion[] =>
  data.regions.filter((mapRegion) => mapRegion.target);
