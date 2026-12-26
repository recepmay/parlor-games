import type { Level } from '@/types/game';

import { tierOf } from '@/libraries/constants/game-data/countries';
import { sampleForLevel } from '@/libraries/utilities/game/levels';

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

const cache = new Map<MapSetId, Promise<MapData>>();

/**
 * The outlines of a map. They are big, so each kind of map is its own download that starts when
 * somebody chooses it. A map that was loaded once is kept, and one that failed can be tried again.
 */
export function loadMapData(id: MapSetId): Promise<MapData> {
  const loaded = cache.get(id);
  if (loaded) return loaded;
  const loading = buildMapData(id);
  cache.set(id, loading);
  loading.catch(() => cache.delete(id));

  return loading;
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

async function buildMapData(id: MapSetId): Promise<MapData> {
  if (id === 'turkey') return (await import('./map-hunt.turkey')).buildTurkey();
  if (id === 'usa') return (await import('./map-hunt.usa')).buildUsa();

  return (await import('./map-hunt.world')).buildWorldSet(id);
}

export const targetsOf = (data: MapData): MapRegion[] =>
  data.regions.filter((mapRegion) => mapRegion.target);
