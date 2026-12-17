import type { Difficulty } from '@/types/game';

import {
  type Direction,
  DIRECTIONS,
  generateMaze,
  isOpen,
  type Maze,
  neighbourCell,
  shortestRoute,
} from '@/components/modules/maze-race/maze-race.logic';
import { wallKey } from '@/components/modules/maze-race/maze-walls';

export interface Rules {
  cells: number;
  /** How long the whole maze is shown before the walls fade. */
  previewMilliseconds: number;
  /** Whether a wall that was bumped into stays visible. */
  remembersBumps: boolean;
  /** Whether the walls stay faintly visible after the preview. */
  visibility: WallVisibility;
}

export type WallVisibility = 'faint' | 'hidden';

export const ROUNDS = 3;
export const BUMP_PENALTY_MILLISECONDS = 1500;

export const RULES: Record<Difficulty, Rules> = {
  easy: { cells: 6, previewMilliseconds: 6000, remembersBumps: true, visibility: 'faint' },
  hard: { cells: 10, previewMilliseconds: 4000, remembersBumps: false, visibility: 'hidden' },
  medium: { cells: 8, previewMilliseconds: 5000, remembersBumps: true, visibility: 'hidden' },
};

export type Phase = 'finished' | 'playing' | 'preview' | 'roundWon';

export interface VanishingState {
  /** Walls that have been bumped into, kept by their key. */
  bumpedWalls: readonly string[];
  bumps: number;
  difficulty: Difficulty;
  elapsedMilliseconds: number;
  finishCell: number;
  maze: Maze;
  phase: Phase;
  position: number;
  previewMillisecondsLeft: number;
  round: number;
  /** Time of each finished round, including the penalty for bumps. */
  roundTimes: readonly number[];
  startCell: number;
  steps: number;
  /** The cells visited this round, in order. */
  trail: readonly number[];
}

/** Time passes. The preview counts down, and after it the clock runs. */
export function advance(state: VanishingState, deltaMilliseconds: number): VanishingState {
  if (state.phase === 'preview') {
    const left = state.previewMillisecondsLeft - deltaMilliseconds;
    return left > 0
      ? { ...state, previewMillisecondsLeft: left }
      : { ...state, phase: 'playing', previewMillisecondsLeft: 0 };
  }
  if (state.phase === 'playing') {
    return { ...state, elapsedMilliseconds: state.elapsedMilliseconds + deltaMilliseconds };
  }
  return state;
}

/** A new round. The maze runs from the top left to the bottom right corner. */
export function createRound(
  difficulty: Difficulty,
  round: number,
  random: () => number,
  roundTimes: readonly number[] = []
): VanishingState {
  const rules = RULES[difficulty];
  const maze = generateMaze(rules.cells, rules.cells, random);
  return {
    bumpedWalls: [],
    bumps: 0,
    difficulty,
    elapsedMilliseconds: 0,
    finishCell: maze.columns * maze.rows - 1,
    maze,
    phase: 'preview',
    position: 0,
    previewMillisecondsLeft: rules.previewMilliseconds,
    round,
    roundTimes,
    startCell: 0,
    steps: 0,
    trail: [0],
  };
}

/** Ends the preview early, for a player who has seen enough. */
export function skipPreview(state: VanishingState): VanishingState {
  return state.phase === 'preview'
    ? { ...state, phase: 'playing', previewMillisecondsLeft: 0 }
    : state;
}

/** Tries to walk one cell. A wall stops the walk and counts as a bump. */
export function step(state: VanishingState, direction: Direction): VanishingState {
  if (state.phase !== 'playing') return state;
  const next = neighbourCell(state.maze, state.position, direction);
  if (next === null || !isOpen(state.maze, state.position, direction)) {
    const key = wallKey(state.maze, state.position, direction);
    return {
      ...state,
      bumpedWalls:
        key && !state.bumpedWalls.includes(key) ? [...state.bumpedWalls, key] : state.bumpedWalls,
      bumps: state.bumps + 1,
    };
  }
  const moved: VanishingState = {
    ...state,
    position: next,
    steps: state.steps + 1,
    trail: [...state.trail, next],
  };
  if (next !== state.finishCell) return moved;
  const time = roundTime(moved);
  return { ...moved, phase: 'roundWon', roundTimes: [...state.roundTimes, time] };
}

/** The time for a round: the clock plus a penalty for each bump into a wall. */
export const roundTime = (state: Pick<VanishingState, 'bumps' | 'elapsedMilliseconds'>): number =>
  state.elapsedMilliseconds + state.bumps * BUMP_PENALTY_MILLISECONDS;

export const totalTime = (state: Pick<VanishingState, 'roundTimes'>): number =>
  state.roundTimes.reduce((sum, time) => sum + time, 0);

/** Whether a wall is drawn, given what the player has been told about this round. */
export function isWallShown(state: VanishingState, key: string): boolean {
  if (state.phase === 'preview' || state.phase === 'roundWon') return true;
  return RULES[state.difficulty].remembersBumps && state.bumpedWalls.includes(key);
}

/** Moves on to the next maze, or finishes after the last. */
export function nextRound(state: VanishingState, random: () => number): VanishingState {
  if (state.phase !== 'roundWon') return state;
  if (state.round >= ROUNDS) return { ...state, phase: 'finished' };
  return createRound(state.difficulty, state.round + 1, random, state.roundTimes);
}

/** The fewest steps through the maze. */
export const shortestPath = (state: VanishingState): number =>
  shortestRoute(state.maze, state.startCell, state.finishCell) ?? 0;

/** The direction a swipe went in, or null for a tap or a swipe that was too short. */
export function swipeDirection(
  horizontal: number,
  vertical: number,
  minimumDistance: number
): Direction | null {
  if (Math.max(Math.abs(horizontal), Math.abs(vertical)) < minimumDistance) return null;
  if (Math.abs(horizontal) >= Math.abs(vertical)) return horizontal > 0 ? 'east' : 'west';
  return vertical > 0 ? 'south' : 'north';
}

const DIRECTION_NAMES = Object.keys(DIRECTIONS) as Direction[];

/** The steps of a shortest route between two cells, as the directions to walk in. */
export function routeDirections(maze: Maze, from: number, to: number): Direction[] {
  const directions: Direction[] = [];
  let cell = from;
  while (cell !== to) {
    const remaining = shortestRoute(maze, cell, to) ?? 0;
    const direction = DIRECTION_NAMES.find((candidate) => {
      const next = neighbourCell(maze, cell, candidate);
      return (
        next !== null &&
        isOpen(maze, cell, candidate) &&
        shortestRoute(maze, next, to) === remaining - 1
      );
    });
    if (!direction) return [];
    directions.push(direction);
    cell = neighbourCell(maze, cell, direction) as number;
  }
  return directions;
}
