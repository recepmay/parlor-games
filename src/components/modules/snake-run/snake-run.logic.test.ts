import { describe, expect, it } from 'vitest';

import {
  GRID_COLUMNS,
  GRID_ROWS,
  newGame,
  placeApple,
  type SnakeState,
  step,
  turn,
} from './snake-run.logic';

describe('snake', () => {
  it('moves one square and keeps its length', () => {
    const start = newGame();
    const next = step(start, 'right');

    expect(next.snake).toHaveLength(start.snake.length);
    expect(next.snake[0]).toEqual({ x: (start.snake[0]?.x ?? 0) + 1, y: start.snake[0]?.y });
  });

  it('grows and scores when it eats the apple', () => {
    const start = newGame();
    const head = start.snake[0] as { x: number; y: number };
    const rigged: SnakeState = { ...start, apple: { x: head.x + 1, y: head.y } };
    const next = step(rigged, 'right');

    expect(next.eaten).toBe(1);
    expect(next.snake).toHaveLength(start.snake.length + 1);
    expect(next.snake.some((part) => part.x === next.apple.x && part.y === next.apple.y)).toBe(
      false
    );
  });

  it('grows by two squares and scores two when it eats a mouse', () => {
    const start = newGame();
    const head = start.snake[0] as { x: number; y: number };

    const rigged: SnakeState = {
      ...start,
      apple: { x: 0, y: 0 },
      mouse: { at: { x: head.x + 1, y: head.y }, stepsLeft: 10 },
    };

    let state = step(rigged, 'right', 1);

    expect(state.eaten).toBe(2);
    expect(state.mouse).toBeNull();
    state = step(step(state, 'right', 1), 'right', 1);

    expect(state.snake).toHaveLength(start.snake.length + 2);
  });

  it('lets a mouse appear sometimes and takes it away when time runs out', () => {
    const started: SnakeState = { ...newGame(), eaten: 1 };
    const withMouse = step(started, 'right', 0);

    expect(withMouse.mouse).not.toBeNull();
    expect(step(started, 'right', 0.99).mouse).toBeNull();
    const fading: SnakeState = { ...withMouse, mouse: { at: { x: 0, y: 0 }, stepsLeft: 1 } };

    expect(step(fading, 'right', 1).mouse).toBeNull();
  });

  it('crashes into a wall and into itself', () => {
    const edge: SnakeState = {
      ...newGame(),
      snake: [
        { x: GRID_COLUMNS - 1, y: 3 },
        { x: GRID_COLUMNS - 2, y: 3 },
      ],
    };

    expect(step(edge, 'right').status).toBe('crashed');

    const curled: SnakeState = {
      ...newGame(),
      snake: [
        { x: 5, y: 5 },
        { x: 5, y: 6 },
        { x: 6, y: 6 },
        { x: 6, y: 5 },
        { x: 6, y: 4 },
      ],
    };

    expect(step(curled, 'right').status).toBe('crashed');
  });

  it('refuses to reverse and always finds a free square for the apple', () => {
    expect(turn('right', 'left', 3)).toBe('right');
    expect(turn('right', 'up', 3)).toBe('up');

    const snake = Array.from({ length: GRID_COLUMNS * GRID_ROWS - 1 }, (_, index) => ({
      x: index % GRID_COLUMNS,
      y: Math.floor(index / GRID_COLUMNS),
    }));

    expect(placeApple(snake)).toEqual({ x: GRID_COLUMNS - 1, y: GRID_ROWS - 1 });
  });
});
