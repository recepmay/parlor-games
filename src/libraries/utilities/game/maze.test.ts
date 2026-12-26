import { describe, expect, it } from 'vitest';

import {
  cellIndex,
  type Direction,
  DIRECTIONS,
  generateMaze,
  isOpen,
  neighbourCell,
  shortestRoute,
  swipeDirection,
} from './maze';
import { randomFromSeed } from './seeded-random';

const ALL_DIRECTIONS = Object.keys(DIRECTIONS) as Direction[];

describe('generating a maze', () => {
  it('lets every cell be reached from every other, with exactly one route', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const maze = generateMaze(9, 7, randomFromSeed(seed));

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
    const maze = generateMaze(8, 8, randomFromSeed(11));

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
    const maze = generateMaze(8, 8, randomFromSeed(5));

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
    expect(generateMaze(8, 8, randomFromSeed(1)).openings).toEqual(
      generateMaze(8, 8, randomFromSeed(1)).openings
    );
    expect(generateMaze(8, 8, randomFromSeed(1)).openings).not.toEqual(
      generateMaze(8, 8, randomFromSeed(2)).openings
    );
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
