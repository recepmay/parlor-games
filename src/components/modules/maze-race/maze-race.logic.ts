import {
  cellIndex,
  type Direction,
  generateMaze,
  isOpen,
  type Maze,
  neighbourCell,
  shortestRoute,
} from '@/libraries/utilities/game/maze';
import { type Player } from '@/libraries/utilities/game/two-player';

export type MazeSize = 'large' | 'medium' | 'small';

/** How many cells wide and high each size of maze is. */
export const MAZE_CELLS: Record<MazeSize, number> = { large: 16, medium: 12, small: 8 };

export interface RaceState {
  elapsedMs: number;
  /** The cell both players are racing to. */
  finishCell: number;
  /** How long each player took, once they have reached the exit. */
  finishTimesMs: Readonly<Record<Player, null | number>>;
  maze: Maze;
  positions: Readonly<Record<Player, number>>;
  startCells: Readonly<Record<Player, number>>;
  status: 'finished' | 'racing';
  winner: null | Player;
}

export type StepResult =
  { ok: false; reason: 'finished' | 'wall' } | { ok: true; state: RaceState };

const FAIRNESS_ATTEMPTS = 400;

/** Moves the clock on while the race is running. */
export function advanceClock(state: RaceState, deltaMs: number): RaceState {
  if (state.status === 'finished' || deltaMs <= 0) return state;

  return { ...state, elapsedMs: state.elapsedMs + deltaMs };
}

/**
 * A new race. Player 1 starts in the bottom left corner, player 2 in the bottom right and the exit is
 * at the top in the middle. Of several mazes that are tried, the one with the most even routes is used.
 */
export function createRace(size: MazeSize, random: () => number): RaceState {
  const cells = MAZE_CELLS[size];

  const startCells = {
    1: cellIndex({ columns: cells }, 0, cells - 1),
    2: cellIndex({ columns: cells }, cells - 1, cells - 1),
  };

  const finishCell = cellIndex({ columns: cells }, Math.floor(cells / 2), 0);
  let best: null | { gap: number; maze: Maze } = null;

  for (let attempt = 0; attempt < FAIRNESS_ATTEMPTS && (best === null || best.gap > 1); attempt++) {
    const maze = generateMaze(cells, cells, random);
    const first = shortestRoute(maze, startCells[1], finishCell) ?? Infinity;
    const second = shortestRoute(maze, startCells[2], finishCell) ?? Infinity;
    const gap = Math.abs(first - second);
    if (best === null || gap < best.gap) best = { gap, maze };
  }

  return {
    elapsedMs: 0,
    finishCell,
    finishTimesMs: { 1: null, 2: null },
    maze: (best as { maze: Maze }).maze,
    positions: { ...startCells },
    startCells,
    status: 'racing',
    winner: null,
  };
}

/** Moves one player one cell, if there is no wall in the way. The state that was passed in is never changed. */
export function stepPlayer(state: RaceState, player: Player, direction: Direction): StepResult {
  if (state.status === 'finished') return { ok: false, reason: 'finished' };
  const from = state.positions[player];
  const to = neighbourCell(state.maze, from, direction);
  if (to === null || !isOpen(state.maze, from, direction)) return { ok: false, reason: 'wall' };
  const positions = { ...state.positions, [player]: to };
  if (to !== state.finishCell) return { ok: true, state: { ...state, positions } };

  return {
    ok: true,
    state: {
      ...state,
      finishTimesMs: { ...state.finishTimesMs, [player]: state.elapsedMs },
      positions,
      status: 'finished',
      winner: player,
    },
  };
}

export const routeLengthFor = (state: RaceState, player: Player) =>
  shortestRoute(state.maze, state.positions[player], state.finishCell);
