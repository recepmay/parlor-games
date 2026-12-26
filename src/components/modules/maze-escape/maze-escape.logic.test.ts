import { describe, expect, it } from 'vitest';

import {
  type Direction,
  DIRECTIONS,
  generateMaze,
  isOpen,
  neighbourCell,
} from '@/libraries/utilities/game/maze';
import { randomFromSeed } from '@/libraries/utilities/game/seeded-random';

import {
  advance,
  createEscape,
  ESCAPE_POINTS,
  type EscapeState,
  isSolvable,
  isVisible,
  move,
  POINTS_PER_GEM,
  reachableCells,
  routeCells,
  RULES,
  scoreOf,
} from './maze-escape.logic';

const DIFFICULTIES = ['easy', 'medium', 'hard'] as const;

const level = (difficulty: (typeof DIFFICULTIES)[number] = 'medium', seed = 3) =>
  createEscape(difficulty, randomFromSeed(seed));

function directionBetween(state: EscapeState, from: number, to: number): Direction {
  return (Object.keys(DIRECTIONS) as Direction[]).find(
    (direction) =>
      neighbourCell(state.maze, from, direction) === to && isOpen(state.maze, from, direction)
  ) as Direction;
}

/** A full play-through: fetch each key in turn, then go to the exit. */
function playThrough(start: EscapeState): EscapeState {
  let state = start;

  for (let index = 0; index < state.doors.length; index++) {
    const keyCell = start.keys[index] as number;
    state = walk(state, routeCells(state.maze, state.position, keyCell));
    // Doors that were crossed on the way have been opened; walk on to the next target only when open.
  }

  return walk(state, routeCells(state.maze, state.position, state.finishCell));
}

/** Walks a cell list, assuming the first cell is where the player stands. */
function walk(state: EscapeState, cells: readonly number[]): EscapeState {
  let current = state;

  for (let index = 1; index < cells.length; index++) {
    current = move(
      current,
      directionBetween(current, cells[index - 1] as number, cells[index] as number)
    );
  }

  return current;
}

describe('route helpers', () => {
  const maze = generateMaze(6, 6, randomFromSeed(9));

  it('finds the only route between two cells, step by step', () => {
    const route = routeCells(maze, 0, 35);

    expect(route[0]).toBe(0);
    expect(route.at(-1)).toBe(35);

    for (let index = 1; index < route.length; index++) {
      const from = route[index - 1] as number;

      const open = (Object.keys(DIRECTIONS) as Direction[]).some(
        (direction) =>
          neighbourCell(maze, from, direction) === route[index] && isOpen(maze, from, direction)
      );

      expect(open).toBe(true);
    }
  });

  it('cuts off the cells behind a blocked cell', () => {
    const route = routeCells(maze, 0, 35);
    const blocked = route[3] as number;
    const reachable = reachableCells(maze, 0, new Set([blocked]));

    expect(reachable.has(0)).toBe(true);
    expect(reachable.has(blocked)).toBe(false);
    expect(reachable.has(35)).toBe(false);
  });
});

describe('a new level', () => {
  it('has the doors on the route and the keys somewhere the player can reach first, on every level', () => {
    for (const difficulty of DIFFICULTIES) {
      for (let seed = 1; seed <= 30; seed++) {
        const state = level(difficulty, seed * 613);
        const route = new Set(routeCells(state.maze, state.startCell, state.finishCell));

        expect(state.doors).toHaveLength(RULES[difficulty].doors);
        for (const door of state.doors) expect(route.has(door)).toBe(true);
        state.keys.forEach((key, index) => {
          const reachable = reachableCells(
            state.maze,
            state.startCell,
            new Set(state.doors.slice(index))
          );

          expect(reachable.has(key)).toBe(true);
        });
      }
    }
  });

  it('can always be finished by collecting keys and opening doors, but not without them', () => {
    for (const difficulty of DIFFICULTIES) {
      for (let seed = 1; seed <= 30; seed++) {
        const state = level(difficulty, seed * 271);

        expect(isSolvable(state)).toBe(true);
        expect(isSolvable({ ...state, keys: state.keys.map(() => -1) })).toBe(false);
      }
    }
  });

  it('puts every item on its own cell, away from the start and the exit', () => {
    for (const difficulty of DIFFICULTIES) {
      const state = level(difficulty, 17);
      const cells = [...state.doors, ...state.keys, ...state.gems];

      expect(new Set(cells).size).toBe(cells.length);
      expect(cells).not.toContain(state.startCell);
      expect(cells).not.toContain(state.finishCell);
      expect(state.gems).toHaveLength(RULES[difficulty].gems);
    }
  });

  it('gives harder levels bigger mazes, more doors and a smaller view', () => {
    expect(RULES.easy.cells).toBeLessThan(RULES.hard.cells);
    expect(RULES.easy.doors).toBeLessThan(RULES.hard.doors);
    expect(RULES.easy.visionRadius).toBeGreaterThanOrEqual(RULES.hard.visionRadius);
  });
});

describe('visibility', () => {
  it('shows only the cells close to the player', () => {
    const state = level('hard', 5);

    expect(isVisible(state, state.startCell)).toBe(true);
    expect(isVisible(state, state.finishCell)).toBe(false);
    const seen = state.maze.openings.filter((_, cell) => isVisible(state, cell)).length;
    expect(seen).toBeLessThan(state.maze.columns * state.maze.rows);
  });

  it('remembers the cells that were seen, and sees new ones as the player moves', () => {
    let state = level('hard', 5);
    const before = state.explored.filter(Boolean).length;
    const route = routeCells(state.maze, state.startCell, state.finishCell);
    state = walk(state, route.slice(0, 5));

    expect(state.explored.filter(Boolean).length).toBeGreaterThan(before);
    expect(state.explored[0]).toBe(true);
  });
});

describe('moving', () => {
  it('stops at a wall without moving', () => {
    const state = level('easy', 2);

    const wall = (Object.keys(DIRECTIONS) as Direction[]).find(
      (direction) => !isOpen(state.maze, 0, direction)
    ) as Direction;

    const after = move(state, wall);

    expect(after.position).toBe(0);
    expect(after.lastEvent).toBe('wall');
    expect(after.steps).toBe(0);
  });

  it('is stopped by a locked door until the key has been picked up', () => {
    const state = level('easy', 2);
    const route = routeCells(state.maze, state.startCell, state.finishCell);
    const doorIndex = route.indexOf(state.doors[0] as number);
    const atDoor = walk({ ...state, doors: [] }, route.slice(0, doorIndex));

    const blocked = move(
      { ...atDoor, doors: state.doors },
      directionBetween(state, route[doorIndex - 1] as number, route[doorIndex] as number)
    );

    expect(blocked.lastEvent).toBe('locked');
    expect(blocked.position).toBe(route[doorIndex - 1]);
  });

  it('picks up a key, opens its door with it and uses the key up', () => {
    const state = level('easy', 2);
    const withKey = walk(state, routeCells(state.maze, state.startCell, state.keys[0] as number));
    expect(withKey.heldKeys).toEqual([0]);

    const doorRoute = routeCells(state.maze, withKey.position, state.doors[0] as number);
    const throughDoor = walk(withKey, doorRoute);

    expect(throughDoor.position).toBe(state.doors[0]);
    expect(throughDoor.openedDoors).toEqual([0]);
    expect(throughDoor.heldKeys).toEqual([]);
  });

  it('lets a player walk back through an opened door', () => {
    const state = level('easy', 2);
    const withKey = walk(state, routeCells(state.maze, state.startCell, state.keys[0] as number));

    const throughDoor = walk(
      withKey,
      routeCells(state.maze, withKey.position, state.doors[0] as number)
    );

    const back = walk(throughDoor, routeCells(state.maze, throughDoor.position, state.startCell));

    expect(back.position).toBe(state.startCell);
  });

  it('collects a gem once, however often the player walks over its cell', () => {
    const state = level('easy', 2);
    const gem = state.gems[0] as number;
    const open: EscapeState = { ...state, doors: [] };
    const first = walk(open, routeCells(open.maze, open.startCell, gem));

    const again = walk(
      walk(first, routeCells(open.maze, gem, open.startCell)),
      routeCells(open.maze, open.startCell, gem)
    );

    expect(first.gemsCollected).toBeGreaterThanOrEqual(1);
    expect(first.gems).not.toContain(gem);
    expect(again.gemsCollected).toBe(first.gemsCollected);
  });

  it('can be finished by a complete play-through, which ends the level', () => {
    for (const difficulty of DIFFICULTIES) {
      const finished = playThrough(level(difficulty, 8));

      expect(finished.phase).toBe('escaped');
      expect(finished.position).toBe(finished.finishCell);
    }
  });

  it('does not move after the level is over', () => {
    const over = { ...level(), phase: 'timeUp' as const };

    expect(move(over, 'east')).toBe(over);
    expect(advance(over, 1000)).toBe(over);
  });
});

describe('the clock and the score', () => {
  it('counts down and catches the player at zero', () => {
    let state = level('easy', 4);
    state = advance(state, 1000);
    expect(state.millisecondsLeft).toBe(RULES.easy.seconds * 1000 - 1000);

    state = advance(state, RULES.easy.seconds * 1000);
    expect(state.phase).toBe('timeUp');
    expect(state.millisecondsLeft).toBe(0);
  });

  it('scores the escape, the gems and the time left, and only the gems if time ran out', () => {
    const start = level('easy', 4);

    const escaped = {
      ...start,
      gemsCollected: 2,
      millisecondsLeft: 10_000,
      phase: 'escaped' as const,
    };

    const caught = { ...start, gemsCollected: 2, phase: 'timeUp' as const };

    expect(scoreOf(escaped)).toBe(ESCAPE_POINTS + 2 * POINTS_PER_GEM + 10 * 5);
    expect(scoreOf(caught)).toBe(2 * POINTS_PER_GEM);
  });
});
