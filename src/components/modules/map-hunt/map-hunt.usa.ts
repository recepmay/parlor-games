import type { GeometryCollection, Topology } from 'topojson-specification';

import { geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import statesAtlas from 'us-atlas/states-albers-10m.json';

import type { Level } from '@/types/game';

import type { MapData, MapRegion } from './map-hunt.geo';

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

export function buildUsa(): MapData {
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
