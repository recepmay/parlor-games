import { describe, expect, it } from 'vitest';

import {
  advanceClock,
  cellIndex,
  createRace,
  type Direction,
  DIRECTIONS,
  generateMaze,
  isOpen,
  MAZE_CELLS,
  type MazeSize,
  neighbourCell,
  type RaceState,
  routeLengthFor,
  shortestRoute,
  stepPlayer,
} from './maze-race.logic';

/** A small deterministic random source, so that the mazes in these tests are always the same. */
function seeded(seed: number) {
  let value = seed;
  return () => {
    value = (value * 16807) % 2147483647;
    return value / 2147483647;
  };
}

const ALL_DIRECTIONS = Object.keys(DIRECTIONS) as Direction[];

describe('generating a maze', () => {
  it('lets every cell be reached from every other, with exactly one route', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const maze = generateMaze(9, 7, seeded(seed));
      const passages = maze.openings.reduce(
        (total, mask) =>
          total +
          ALL_DIRECTIONS.filter((direction) => (mask & DIRECTIONS[direction].bit) !== 0).length,
        0
      );

      // A tree over n cells has n - 1 passages, and each is counted from both of its ends.
      expect(passages).toBe(2 * (9 * 7 - 1));
      for (let cell = 0; cell < 9 * 7; cell++) expect(shortestRoute(maze, 0, cell)).not.toBeNull();
    }
  });

  it('has a wall on one side of a passage exactly when it has one on the other', () => {
    const maze = generateMaze(8, 8, seeded(11));

    for (let cell = 0; cell < 64; cell++) {
      for (const direction of ALL_DIRECTIONS) {
        const next = neighbourCell(maze, cell, direction);
        if (next !== null) {
          expect(isOpen(maze, cell, direction)).toBe(
            isOpen(maze, next, DIRECTIONS[direction].opposite)
          );
        }
      }
    }
  });

  it('never opens a passage through the outer edge', () => {
    const maze = generateMaze(8, 8, seeded(5));

    for (let column = 0; column < 8; column++) {
      expect(isOpen(maze, cellIndex(maze, column, 0), 'north')).toBe(false);
      expect(isOpen(maze, cellIndex(maze, column, 7), 'south')).toBe(false);
    }
    for (let row = 0; row < 8; row++) {
      expect(isOpen(maze, cellIndex(maze, 0, row), 'west')).toBe(false);
      expect(isOpen(maze, cellIndex(maze, 7, row), 'east')).toBe(false);
    }
  });

  it('is different for different random numbers and the same for the same ones', () => {
    expect(generateMaze(8, 8, seeded(1)).openings).toEqual(generateMaze(8, 8, seeded(1)).openings);
    expect(generateMaze(8, 8, seeded(1)).openings).not.toEqual(
      generateMaze(8, 8, seeded(2)).openings
    );
  });
});

describe('a new race', () => {
  it.each(['small', 'medium', 'large'] as MazeSize[])(
    'is solvable and even in the %s size',
    (size) => {
      for (const seed of [1, 2, 3]) {
        const race = createRace(size, seeded(seed));
        const first = routeLengthFor(race, 1);
        const second = routeLengthFor(race, 2);

        expect(race.maze.columns).toBe(MAZE_CELLS[size]);
        expect(first).not.toBeNull();
        expect(second).not.toBeNull();
        expect(Math.abs((first as number) - (second as number))).toBeLessThanOrEqual(2);
      }
    }
  );

  it('puts the players in the bottom corners and the exit at the top', () => {
    const race = createRace('small', seeded(9));

    expect(race.positions[1]).toBe(cellIndex(race.maze, 0, 7));
    expect(race.positions[2]).toBe(cellIndex(race.maze, 7, 7));
    expect(race.finishCell).toBe(cellIndex(race.maze, 4, 0));
    expect(race.status).toBe('racing');
    expect(race.elapsedMs).toBe(0);
  });
});

/** Walks a player along the shortest route to the exit, as a list of directions. */
function routeFor(race: RaceState, player: 1 | 2): Direction[] {
  const directions: Direction[] = [];
  let cell = race.positions[player];
  while (cell !== race.finishCell) {
    const remaining = shortestRoute(race.maze, cell, race.finishCell) as number;
    const next = ALL_DIRECTIONS.find((direction) => {
      const target = neighbourCell(race.maze, cell, direction);
      return (
        target !== null &&
        isOpen(race.maze, cell, direction) &&
        shortestRoute(race.maze, target, race.finishCell) === remaining - 1
      );
    }) as Direction;
    directions.push(next);
    cell = neighbourCell(race.maze, cell, next) as number;
  }
  return directions;
}

describe('moving', () => {
  const race = createRace('small', seeded(21));

  it('moves a player through an opening, and only that player', () => {
    const [direction] = routeFor(race, 1) as [Direction];
    const result = stepPlayer(race, 1, direction);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.state.positions[1]).toBe(neighbourCell(race.maze, race.positions[1], direction));
    expect(result.state.positions[2]).toBe(race.positions[2]);
  });

  it('refuses to move through a wall or off the maze', () => {
    const walls = ALL_DIRECTIONS.filter(
      (direction) => !isOpen(race.maze, race.positions[1], direction)
    );

    expect(walls.length).toBeGreaterThan(0);
    for (const direction of walls) {
      expect(stepPlayer(race, 1, direction)).toEqual({ ok: false, reason: 'wall' });
    }
    expect(stepPlayer(race, 1, 'south')).toEqual({ ok: false, reason: 'wall' });
    expect(stepPlayer(race, 1, 'west')).toEqual({ ok: false, reason: 'wall' });
  });

  it('lets the two players move independently of each other', () => {
    const first = stepPlayer(race, 1, routeFor(race, 1)[0] as Direction);
    if (!first.ok) throw new Error('first move refused');
    const second = stepPlayer(first.state, 2, routeFor(first.state, 2)[0] as Direction);

    expect(second.ok).toBe(true);
    if (!second.ok) return;
    expect(second.state.positions[1]).toBe(first.state.positions[1]);
    expect(second.state.positions[2]).not.toBe(race.positions[2]);
  });

  it('never changes the state it was given', () => {
    const before = { ...race.positions };
    stepPlayer(race, 1, routeFor(race, 1)[0] as Direction);

    expect(race.positions).toEqual(before);
  });
});

describe('finishing', () => {
  it('is won by the first player to reach the exit, with the time they took', () => {
    let race = advanceClock(createRace('small', seeded(33)), 4000);
    const route = routeFor(race, 2);
    for (const direction of route) {
      const result = stepPlayer(race, 2, direction);
      if (!result.ok) throw new Error('refused');
      race = result.state;
    }

    expect(race.status).toBe('finished');
    expect(race.winner).toBe(2);
    expect(race.finishTimesMs).toEqual({ 1: null, 2: 4000 });
    expect(race.positions[2]).toBe(race.finishCell);
  });

  it('accepts no more moves, and the clock stops, once there is a winner', () => {
    let race = createRace('small', seeded(33));
    for (const direction of routeFor(race, 1)) {
      const result = stepPlayer(race, 1, direction);
      if (!result.ok) throw new Error('refused');
      race = result.state;
    }

    expect(stepPlayer(race, 2, 'north')).toEqual({ ok: false, reason: 'finished' });
    expect(advanceClock(race, 500)).toBe(race);
  });

  it('keeps time only while the race is on', () => {
    const race = createRace('small', seeded(2));

    expect(advanceClock(race, 250).elapsedMs).toBe(250);
    expect(advanceClock(advanceClock(race, 250), 250).elapsedMs).toBe(500);
    expect(advanceClock(race, -5)).toBe(race);
  });
});
