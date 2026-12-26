import { createRace } from '@/components/modules/maze-race/maze-race.logic';
import {
  type Direction,
  DIRECTIONS,
  isOpen,
  type Maze,
  neighbourCell,
} from '@/libraries/utilities/game/maze';
import { randomFromSeed } from '@/libraries/utilities/game/seeded-random';

import type { Table } from '../support/table';

import { memoryOf, ONWARDS, type Player } from './player';

const ARROWS: Record<Direction, string> = {
  east: 'ArrowRight',
  north: 'ArrowUp',
  south: 'ArrowDown',
  west: 'ArrowLeft',
};

/** What can be seen of a maze that is drawn as an SVG. Places are cells, counted row by row. */
interface MazeView {
  columns: number;
  /** Locked doors by their number. */
  doors: { cell: number; number: string }[];
  exit: null | number;
  keys: { cell: number; number: string }[];
  player: number;
  rows: number;
  unseen: number[];
  /** Walls as `cell:east` or `cell:south`. */
  walls: string[];
}

const readMaze = (table: Table): Promise<MazeView> =>
  table.stage
    .locator('svg[class*="maze"]')
    .first()
    .evaluate((svg) => {
      const read = (element: Element | null, name: string) =>
        Number(element?.getAttribute(name) ?? 0);

      const all = (part: string) => [...svg.querySelectorAll(`[class*="_${part}"]`)];
      const border = all('border')[0] ?? null;
      const columns = read(border, 'width');

      const cellOf = (element: Element, horizontal: string, vertical: string) =>
        Math.floor(read(element, vertical) + 0.01) * columns +
        Math.floor(read(element, horizontal) + 0.01);

      const numbered = (part: string, horizontal: string, vertical: string) =>
        all(part).map((element) => ({
          cell: cellOf(element, horizontal, vertical),
          number: element.parentElement?.textContent?.trim() ?? '',
        }));

      const exit = all('exit')[0] ?? all('finish')[0];

      return {
        columns,
        doors: numbered('door', 'x', 'y'),
        exit: exit ? cellOf(exit, 'x', 'y') : null,
        keys: numbered('key', 'cx', 'cy'),
        player: all('player')[0] ? cellOf(all('player')[0] as Element, 'cx', 'cy') : 0,
        rows: read(border, 'height'),
        unseen: all('fog').map((element) => cellOf(element, 'x', 'y')),
        walls: [...svg.querySelectorAll('line')].map((line) => {
          const isUpright = read(line, 'x1') === read(line, 'x2');

          return isUpright
            ? `${read(line, 'y1') * columns + read(line, 'x1') - 1}:east`
            : `${(read(line, 'y1') - 1) * columns + read(line, 'x1')}:south`;
        }),
      };
    });

/** The steps to the nearest of these cells, or null when none can be reached. */
function routeTo(
  size: Pick<Maze, 'columns' | 'rows'>,
  from: number,
  goals: readonly number[],
  canStep: (cell: number, direction: Direction, next: number) => boolean
): Direction[] | null {
  const routes = new Map<number, Direction[]>([[from, []]]);

  for (const [cell, route] of routes) {
    if (goals.includes(cell)) return route;

    for (const direction of Object.keys(DIRECTIONS) as Direction[]) {
      const next = neighbourCell(size, cell, direction);
      if (next === null || routes.has(next) || !canStep(cell, direction, next)) continue;
      routes.set(next, [...route, direction]);
    }
  }

  return null;
}

const isBlocked = (walls: ReadonlySet<string>, cell: number, direction: Direction, next: number) =>
  walls.has(
    direction === 'east' || direction === 'south'
      ? `${cell}:${direction}`
      : `${next}:${direction === 'west' ? 'east' : 'south'}`
  );

const walkedMaze = memoryOf<{ round: string; route: Direction[] }>(() => ({
  round: '',
  route: [],
}));

/** Learns the route while the walls can still be seen, and walks it once they are gone. */
export const mazeRemembering: Player = {
  pace: 60,
  patience: 400,
  plays: 'to win',
  takeTurn: async (table) => {
    if (await table.press(/^(next maze|see result)/i)) return;
    const memory = walkedMaze(table);

    if (memory.route.length === 0) {
      const maze = await readMaze(table);
      const walls = new Set(maze.walls);

      memory.route =
        routeTo(
          maze,
          maze.player,
          [maze.exit ?? 0],
          (cell, direction, next) => !isBlocked(walls, cell, direction, next)
        ) ?? [];
    }

    if (await table.press(/^hide the walls/i)) return;
    const direction = memory.route.shift();
    if (direction) await table.pressKey(ARROWS[direction]);
  },
};

/** Looks around in the dark: a key first, then the exit, then the nearest place not seen yet. */
export const mazeExploring: Player = {
  pace: 60,
  patience: 500,
  plays: 'to win',
  takeTurn: async (table) => {
    const maze = await readMaze(table);
    const walls = new Set(maze.walls);
    const held = heldKeys(table);
    const closed = maze.doors.filter(({ number }) => !held.has(number)).map(({ cell }) => cell);

    const search = (goals: readonly number[]) =>
      routeTo(
        maze,
        maze.player,
        goals,
        (cell, direction, next) =>
          !isBlocked(walls, cell, direction, next) &&
          !closed.includes(next) &&
          (!maze.unseen.includes(next) || goals.includes(next))
      );

    const route =
      search(maze.keys.map(({ cell }) => cell)) ??
      (maze.exit === null ? null : search([maze.exit])) ??
      search(maze.unseen);

    const [direction] = route ?? [];
    if (!direction) return;
    const next = neighbourCell(maze, maze.player, direction);
    const key = maze.keys.find(({ cell }) => cell === next);
    if (key) held.add(key.number);
    await table.pressKey(ARROWS[direction]);
  },
};

const heldKeys = memoryOf(() => new Set<string>());

const RACE_SEED = 8;
const RACE_KEYS: Record<Direction, string> = { east: 'd', north: 'w', south: 's', west: 'a' };
const racePlan = memoryOf<{ route: Direction[] | null }>(() => ({ route: null }));

/** Player 1 knows the way, because the maze was dealt from a number this player knows. */
export const mazeRacer: Player = {
  pace: 40,
  startsAlone: true,
  takeTurn: async (table) => {
    const plan = racePlan(table);

    if (!plan.route) {
      await table.openSettings();
      await table.stackTheDeck(RACE_SEED);
      await table.page.getByRole('radio', { name: /^Small/ }).click({ force: true });
      const race = createRace('small', randomFromSeed(RACE_SEED));

      plan.route = routeTo(race.maze, race.positions[1], [race.finishCell], (cell, direction) =>
        isOpen(race.maze, cell, direction)
      );

      await table.press(ONWARDS);

      return;
    }

    const direction = plan.route.shift();
    if (direction) await table.pressKey(RACE_KEYS[direction]);
  },
};
