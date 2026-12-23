import type { Level } from '@/types/game';

import { randomInt } from '@/libraries/utilities/random';

/** A landscape board, so it uses the width of the play area. */
export const GRID_COLUMNS = 20;
export const GRID_ROWS = 13;

export type Heading = 'down' | 'left' | 'right' | 'up';

export interface Mouse {
  at: Point;
  stepsLeft: number;
}

export interface Point {
  x: number;
  y: number;
}

export interface SnakeState {
  apple: Point;
  /** Apples eaten. A mouse counts for two. */
  eaten: number;
  /** Squares the snake still has to grow by. */
  growth: number;
  heading: Heading;
  /** A bonus mouse that sometimes appears and runs out of time if nobody eats it. */
  mouse: Mouse | null;
  snake: Point[];
  status: 'crashed' | 'playing';
}

export const MOUSE_CHANCE_PER_STEP = 0.05;
export const MOUSE_LIFETIME_STEPS = 45;
export const MOUSE_GROWTH = 2;

/** Apples to eat to win, and how long a step takes in milliseconds. */
export const LEVELS: Record<Level, { apples: number; stepMs: number }> = {
  easy: { apples: 8, stepMs: 190 },
  hard: { apples: 18, stepMs: 105 },
  medium: { apples: 12, stepMs: 140 },
  veryEasy: { apples: 5, stepMs: 240 },
  veryHard: { apples: 25, stepMs: 85 },
};

const OFFSETS: Record<Heading, Point> = {
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
  up: { x: 0, y: -1 },
};

const OPPOSITE: Record<Heading, Heading> = { down: 'up', left: 'right', right: 'left', up: 'down' };

export function newGame(): SnakeState {
  const middleColumn = Math.floor(GRID_COLUMNS / 2);
  const middleRow = Math.floor(GRID_ROWS / 2);
  const snake = [
    { x: middleColumn, y: middleRow },
    { x: middleColumn - 1, y: middleRow },
    { x: middleColumn - 2, y: middleRow },
  ];
  return {
    apple: placeApple(snake),
    eaten: 0,
    growth: 0,
    heading: 'right',
    mouse: null,
    snake,
    status: 'playing',
  };
}

export function placeApple(snake: readonly Point[], avoid: readonly Point[] = []): Point {
  const free: Point[] = [];
  for (let row = 0; row < GRID_ROWS; row += 1) {
    for (let column = 0; column < GRID_COLUMNS; column += 1) {
      const point = { x: column, y: row };
      if (![...snake, ...avoid].some((taken) => samePoint(taken, point))) free.push(point);
    }
  }
  return free[randomInt(0, free.length)] as Point;
}

export function samePoint(first: Point, second: Point): boolean {
  return first.x === second.x && first.y === second.y;
}

/** Moves one square. `chance` is a number from 0 to 1 that decides whether a mouse shows up, so tests can control it. */
export function step(state: SnakeState, heading: Heading, chance = Math.random()): SnakeState {
  const offset = OFFSETS[heading];
  const head = state.snake[0] as Point;
  const next = { x: head.x + offset.x, y: head.y + offset.y };
  const ateApple = samePoint(next, state.apple);
  const ateMouse = state.mouse !== null && samePoint(next, state.mouse.at);
  const growth = state.growth + (ateApple ? 1 : 0) + (ateMouse ? MOUSE_GROWTH : 0);
  // The tail moves out of the way this step unless the snake still has growing to do.
  const body = growth > 0 ? state.snake : state.snake.slice(0, -1);
  const hitWall = next.x < 0 || next.y < 0 || next.x >= GRID_COLUMNS || next.y >= GRID_ROWS;
  if (hitWall || body.some((part) => samePoint(part, next))) {
    return { ...state, heading, status: 'crashed' };
  }
  const snake = [next, ...body];
  const apple = ateApple ? placeApple(snake, state.mouse ? [state.mouse.at] : []) : state.apple;
  let mouse = ateMouse ? null : state.mouse;
  if (mouse) {
    mouse = mouse.stepsLeft <= 1 ? null : { ...mouse, stepsLeft: mouse.stepsLeft - 1 };
  } else if (chance < MOUSE_CHANCE_PER_STEP && state.eaten > 0) {
    mouse = { at: placeApple(snake, [apple]), stepsLeft: MOUSE_LIFETIME_STEPS };
  }
  return {
    apple,
    eaten: state.eaten + (ateApple ? 1 : 0) + (ateMouse ? 2 : 0),
    growth: Math.max(0, growth - 1),
    heading,
    mouse,
    snake,
    status: 'playing',
  };
}

/** A turn straight back into the body is ignored. */
export function turn(heading: Heading, wanted: Heading, length: number): Heading {
  return length > 1 && OPPOSITE[heading] === wanted ? heading : wanted;
}
