import { describe, expect, it } from 'vitest';

import {
  type Direction,
  DIRECTIONS,
  isOpen,
  neighbourCell,
  shortestRoute,
} from '@/components/modules/maze-race/maze-race.logic';
import { wallKey } from '@/components/modules/maze-race/maze-walls';
import { randomFromSeed } from '@/libraries/utilities/seeded-random';

import {
  advance,
  BUMP_PENALTY_MILLISECONDS,
  createRound,
  isWallShown,
  nextRound,
  ROUNDS,
  roundTime,
  routeDirections,
  RULES,
  shortestPath,
  skipPreview,
  step,
  swipeDirection,
  totalTime,
  type VanishingState,
} from './vanishing-maze.logic';

const DIRECTION_NAMES = Object.keys(DIRECTIONS) as Direction[];
const newRound = (difficulty: 'easy' | 'hard' | 'medium' = 'easy', seed = 7) =>
  createRound(difficulty, 1, randomFromSeed(seed));
const playing = (difficulty: 'easy' | 'hard' | 'medium' = 'easy', seed = 7) =>
  skipPreview(newRound(difficulty, seed));

const solution = (state: VanishingState): Direction[] =>
  routeDirections(state.maze, state.startCell, state.finishCell);

describe('a new round', () => {
  it('has a maze that can always be solved, in every size', () => {
    for (const difficulty of ['easy', 'medium', 'hard'] as const) {
      for (let seed = 1; seed <= 25; seed++) {
        const state = newRound(difficulty, seed * 977);

        expect(state.maze.columns).toBe(RULES[difficulty].cells);
        expect(shortestRoute(state.maze, state.startCell, state.finishCell)).not.toBeNull();
      }
    }
  });

  it('is different each time', () => {
    expect(newRound('medium', 1).maze.openings).not.toEqual(newRound('medium', 2).maze.openings);
  });

  it('starts with the whole maze on show', () => {
    const state = newRound();

    expect(state.phase).toBe('preview');
    expect(state.previewMillisecondsLeft).toBe(RULES.easy.previewMilliseconds);
    expect(isWallShown(state, '0:east')).toBe(true);
  });

  it('gives harder levels bigger mazes and a shorter look', () => {
    expect(RULES.easy.cells).toBeLessThan(RULES.hard.cells);
    expect(RULES.easy.previewMilliseconds).toBeGreaterThan(RULES.hard.previewMilliseconds);
  });
});

describe('the preview', () => {
  it('counts down, and then hands over to play without running the clock', () => {
    let state = advance(newRound(), 2000);
    expect(state.phase).toBe('preview');
    expect(state.elapsedMilliseconds).toBe(0);

    state = advance(state, RULES.easy.previewMilliseconds);
    expect(state.phase).toBe('playing');
    expect(state.elapsedMilliseconds).toBe(0);
  });

  it('can be skipped', () => {
    expect(skipPreview(newRound()).phase).toBe('playing');
  });

  it('does not allow walking while the maze is shown', () => {
    const state = newRound();

    expect(step(state, 'east')).toBe(state);
    expect(step(state, 'south')).toBe(state);
  });
});

describe('walking', () => {
  it('runs the clock while playing', () => {
    expect(advance(playing(), 250).elapsedMilliseconds).toBe(250);
  });

  it('moves through an opening and records the trail', () => {
    const state = playing();
    const direction = DIRECTION_NAMES.find((candidate) =>
      isOpen(state.maze, 0, candidate)
    ) as Direction;
    const moved = step(state, direction);

    expect(moved.position).toBe(neighbourCell(state.maze, 0, direction));
    expect(moved.steps).toBe(1);
    expect(moved.trail).toEqual([0, moved.position]);
    expect(moved.bumps).toBe(0);
  });

  it('is stopped by a wall, which counts as a bump', () => {
    const state = playing();
    const wall = DIRECTION_NAMES.find(
      (candidate) =>
        neighbourCell(state.maze, 0, candidate) !== null && !isOpen(state.maze, 0, candidate)
    );
    const bumped = step(state, (wall ?? 'east') as Direction);

    if (wall) {
      expect(bumped.position).toBe(0);
      expect(bumped.bumps).toBe(1);
      expect(bumped.bumpedWalls).toEqual([wallKey(state.maze, 0, wall)]);
    }
  });

  it('counts the edge of the maze as a wall without remembering it', () => {
    const bumped = step(playing(), 'north');

    expect(bumped.bumps).toBe(1);
    expect(bumped.position).toBe(0);
    expect(bumped.bumpedWalls).toEqual([]);
  });

  it('does not list the same wall twice', () => {
    const state = playing();
    const wall = DIRECTION_NAMES.find(
      (candidate) =>
        neighbourCell(state.maze, 0, candidate) !== null && !isOpen(state.maze, 0, candidate)
    ) as Direction;
    const twice = step(step(state, wall), wall);

    expect(twice.bumps).toBe(2);
    expect(twice.bumpedWalls).toHaveLength(1);
  });
});

describe('wall visibility after the preview', () => {
  const wallDirectionOf = (state: VanishingState) =>
    DIRECTION_NAMES.find(
      (candidate) =>
        neighbourCell(state.maze, 0, candidate) !== null && !isOpen(state.maze, 0, candidate)
    );

  /** A round whose start cell has a wall to bump into: a corner cell is sometimes open both ways. */
  const playingNextToAWall = (difficulty: 'easy' | 'hard' | 'medium') => {
    for (let seed = 11; ; seed++) {
      const state = playing(difficulty, seed);
      const direction = wallDirectionOf(state);
      if (direction) return { direction, key: wallKey(state.maze, 0, direction) as string, state };
    }
  };

  it('hides the walls, and shows a bumped one on the easier levels', () => {
    for (const difficulty of ['easy', 'medium'] as const) {
      const { direction, key, state } = playingNextToAWall(difficulty);

      expect(isWallShown(state, key)).toBe(false);
      expect(isWallShown(step(state, direction), key)).toBe(true);
    }
  });

  it('never shows a wall on the hardest level, even after a bump', () => {
    const { direction, key, state } = playingNextToAWall('hard');

    expect(isWallShown(step(state, direction), key)).toBe(false);
  });
});

describe('finishing', () => {
  it('is possible by following the solution, in exactly the shortest number of steps', () => {
    for (const seed of [3, 19, 83]) {
      let state = playing('medium', seed);
      for (const direction of solution(state)) state = step(state, direction);

      expect(state.phase).toBe('roundWon');
      expect(state.steps).toBe(shortestPath(playing('medium', seed)));
      expect(state.roundTimes).toHaveLength(1);
    }
  });

  it('adds a penalty to the time for each bump', () => {
    expect(roundTime({ bumps: 2, elapsedMilliseconds: 10_000 })).toBe(
      10_000 + 2 * BUMP_PENALTY_MILLISECONDS
    );
  });

  it('plays three mazes and then finishes, adding up the times', () => {
    let state = playing('easy', 5);
    for (let round = 1; round <= ROUNDS; round++) {
      expect(state.round).toBe(round);
      state = advance(state, 1000);
      for (const direction of solution(state)) state = step(state, direction);
      state = nextRound(state, randomFromSeed(round));
      if (round < ROUNDS) state = skipPreview(state);
    }

    expect(state.phase).toBe('finished');
    expect(state.roundTimes).toHaveLength(ROUNDS);
    expect(totalTime(state)).toBe(ROUNDS * 1000);
  });

  it('only moves on after a round is won', () => {
    const state = playing();

    expect(nextRound(state, Math.random)).toBe(state);
  });
});

describe('swiping', () => {
  it('picks the main direction of the swipe', () => {
    expect(swipeDirection(40, 5, 24)).toBe('east');
    expect(swipeDirection(-40, 5, 24)).toBe('west');
    expect(swipeDirection(3, 50, 24)).toBe('south');
    expect(swipeDirection(3, -50, 24)).toBe('north');
  });

  it('ignores taps and tiny movements', () => {
    expect(swipeDirection(5, 5, 24)).toBeNull();
    expect(swipeDirection(0, 0, 24)).toBeNull();
  });
});
