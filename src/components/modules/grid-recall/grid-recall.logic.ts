import { type IconName } from '@/libraries/constants/icons';
import { sample, shuffle } from '@/libraries/utilities/game/random';

export type PicIcon = Extract<IconName, `pic-${string}`>;

export const PIC_ICONS: readonly PicIcon[] = [
  'pic-star',
  'pic-heart',
  'pic-moon',
  'pic-sun',
  'pic-leaf',
  'pic-cloud',
  'pic-bolt',
  'pic-anchor',
  'pic-bell',
  'pic-key',
  'pic-music',
  'pic-gem',
  'pic-flame',
  'pic-snow',
  'pic-umbrella',
  'pic-crown',
];

/** Grid sizes offered before the game starts (squares per side). */
export const GRID_SIZES = [3, 4, 5, 6] as const;
export type GridSize = (typeof GRID_SIZES)[number];

/** How many icons the first level shows, and so how crowded the board gets. */
export const DENSITIES = ['few', 'normal', 'many'] as const;
export type Density = (typeof DENSITIES)[number];

export interface Setup {
  density: Density;
  gridSize: GridSize;
}

export const DEFAULT_SETUP: Setup = { density: 'normal', gridSize: 4 };

/** Seconds to study the board before the icons are hidden. */
export const MEMORISE_SECONDS = 15;
const LEVELS_PER_GAME = 6;
const FIRST_LEVEL_ICONS: Record<Density, number> = { few: 2, many: 5, normal: 3 };

export const cellCount = (gridSize: GridSize): number => gridSize * gridSize;

export interface Level {
  /** Icons in the order they will be asked for. */
  askOrder: PicIcon[];
  placements: Placement[];
}

export interface Placement {
  cell: number;
  icon: PicIcon;
}

/** Distinct icons on distinct cells; asked back in a shuffled order. */
export function buildLevel(setup: Setup, levelIndex: number): Level {
  const size = levelSizes(setup)[levelIndex];
  if (size === undefined) throw new Error(`No such level: ${levelIndex}`);

  const cells = sample(
    Array.from({ length: cellCount(setup.gridSize) }, (_, index) => index),
    size
  );

  const icons = sample(PIC_ICONS, size);
  const placements = cells.map((cell, index) => ({ cell, icon: icons[index] as PicIcon }));

  return { askOrder: shuffle(icons), placements };
}

/**
 * Icons per level: one more each level, starting from the chosen density. The board never fills up
 * completely (at least one square stays empty) and there are only so many different icons, so a small
 * grid with many icons ends up with fewer levels.
 */
export function levelSizes({ density, gridSize }: Setup): number[] {
  const most = Math.min(cellCount(gridSize) - 1, PIC_ICONS.length);

  return Array.from(
    { length: LEVELS_PER_GAME },
    (_, index) => FIRST_LEVEL_ICONS[density] + index
  ).filter((size) => size <= most);
}

export const iconAt = (level: Level, cell: number): PicIcon | undefined =>
  level.placements.find((placement) => placement.cell === cell)?.icon;

/** A recall is right only if the chosen cell holds the icon being asked for. */
export const isRecallCorrect = (level: Level, asked: PicIcon, cell: number): boolean =>
  iconAt(level, cell) === asked;
