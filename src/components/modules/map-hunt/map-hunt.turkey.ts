import type { Level } from '@/types/game';

import provinces from '@/libraries/constants/game-data/turkey-provinces.json';

import type { MapData } from './map-hunt.geo';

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

export function buildTurkey(): MapData {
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
