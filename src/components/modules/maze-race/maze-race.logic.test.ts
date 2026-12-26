import { describe, expect, it } from 'vitest';

import {
  cellIndex,
  type Direction,
  DIRECTIONS,
  isOpen,
  neighbourCell,
  shortestRoute,
} from '@/libraries/utilities/game/maze';

import {
  advanceClock,
  createRace,
  MAZE_CELLS,
  type MazeSize,
  type RaceState,
  routeLengthFor,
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
