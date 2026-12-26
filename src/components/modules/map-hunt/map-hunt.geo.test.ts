import { beforeAll, describe, expect, it } from 'vitest';

import { LEVELS } from '@/types/game';

import {
  loadMapData,
  MAP_SET_IDS,
  type MapData,
  type MapSetId,
  pickTargets,
  targetsOf,
} from './map-hunt.geo';

describe('map geometry', () => {
  const maps = new Map<MapSetId, MapData>();
  const getMapData = (id: MapSetId) => maps.get(id) as MapData;

  beforeAll(async () => {
    for (const id of MAP_SET_IDS) maps.set(id, await loadMapData(id));
  });

  it('has every set drawable with non-empty paths and unique target names', () => {
    MAP_SET_IDS.forEach((id) => {
      const data = getMapData(id);
      const targets = targetsOf(data);
      expect(targets.length, id).toBeGreaterThanOrEqual(10);
      targets.forEach((t) => expect(t.path.length, `${id}/${t.name}`).toBeGreaterThan(10));
      expect(new Set(targets.map((t) => t.name)).size, id).toBe(targets.length);
      expect(new Set(targets.map((t) => t.id)).size, id).toBe(targets.length);
    });
  });

  it('gives every drawn region, targets or not, a unique id (React keys)', () => {
    MAP_SET_IDS.forEach((id) => {
      const ids = getMapData(id).regions.map((mapRegion) => mapRegion.id);
      expect(new Set(ids).size, id).toBe(ids.length);
    });
  });

  it('draws all 81 Turkish provinces as targets, with some of each level', () => {
    const provinces = targetsOf(getMapData('turkey'));
    expect(provinces).toHaveLength(81);
    LEVELS.forEach((level) =>
      expect(
        provinces.filter((province) => province.level === level).length,
        level
      ).toBeGreaterThanOrEqual(8)
    );
  });

  it('can deal a full match on every map and at every level', () => {
    MAP_SET_IDS.forEach((id) =>
      LEVELS.forEach((level) =>
        expect(pickTargets(getMapData(id), 10, level), `${id}/${level}`).toHaveLength(10)
      )
    );
  });

  it('draws exactly the fifty US states as targets, with enough of each level to play', () => {
    const states = targetsOf(getMapData('usa'));
    expect(states).toHaveLength(50);
    expect(states.map((state) => state.name)).toEqual(
      expect.arrayContaining(['Texas', 'Alaska', 'Hawaii', 'Rhode Island'])
    );
    (['easy', 'medium', 'hard'] as const).forEach((level) =>
      expect(states.filter((state) => state.level === level).length).toBeGreaterThanOrEqual(8)
    );
    // The two outer levels are small on purpose: they hold the best known and the most obscure states.
    (['veryEasy', 'veryHard'] as const).forEach((level) =>
      expect(states.filter((state) => state.level === level).length).toBeGreaterThanOrEqual(5)
    );
  });

  it('keeps each continent to its own countries', () => {
    const names = (id: MapSetId) => targetsOf(getMapData(id)).map((t) => t.name);
    expect(names('europe')).toEqual(expect.arrayContaining(['France', 'Germany', 'Spain']));
    expect(names('europe')).not.toContain('Brazil');
    expect(names('africa')).toEqual(expect.arrayContaining(['Egypt', 'Kenya']));
    expect(names('africa')).not.toContain('France');
    expect(names('asia')).toEqual(expect.arrayContaining(['Japan', 'India']));
    expect(names('americas')).toEqual(expect.arrayContaining(['Brazil', 'Canada']));
    expect(names('world').length).toBeGreaterThan(60);
  });

  it('is cached: the same object comes back', async () => {
    expect(await loadMapData('europe')).toBe(getMapData('europe'));
  });
});
