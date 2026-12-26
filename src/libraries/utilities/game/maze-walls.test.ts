import { describe, expect, it } from 'vitest';

import { generateMaze, isOpen, type Maze } from '@/libraries/utilities/game/maze';

import { interiorWalls, wallKey } from './maze-walls';

const maze: Maze = generateMaze(6, 5, () => 0.37);

describe('interiorWalls', () => {
  it('lists each closed wall between two cells exactly once', () => {
    const walls = interiorWalls(maze);
    const keys = new Set(walls.map((wall) => wall.key));
    // A perfect maze joins its cells with columns * rows - 1 openings.
    const totalInterior = (maze.columns - 1) * maze.rows + maze.columns * (maze.rows - 1);

    expect(keys.size).toBe(walls.length);
    expect(walls).toHaveLength(totalInterior - (maze.columns * maze.rows - 1));
  });

  it('has no wall where the maze is open', () => {
    const keys = new Set(interiorWalls(maze).map((wall) => wall.key));

    for (let cell = 0; cell < maze.columns * maze.rows; cell++) {
      if (cell % maze.columns < maze.columns - 1 && isOpen(maze, cell, 'east')) {
        expect(keys.has(`${cell}:east`)).toBe(false);
      }
    }
  });
});

describe('wallKey', () => {
  it('gives the same key from both sides of a wall', () => {
    expect(wallKey(maze, 0, 'east')).toBe(wallKey(maze, 1, 'west'));
    expect(wallKey(maze, 0, 'south')).toBe(wallKey(maze, maze.columns, 'north'));
  });

  it('gives nothing at the edge of the maze', () => {
    expect(wallKey(maze, 0, 'north')).toBeNull();
    expect(wallKey(maze, 0, 'west')).toBeNull();
  });
});
