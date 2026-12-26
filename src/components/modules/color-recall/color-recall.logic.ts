import type { Difficulty } from '@/types/game';

import { drawIntegerFromSeed } from '@/libraries/utilities/game/seeded-random';

export type Phase = 'cleared' | 'countdown' | 'failed' | 'finished' | 'memorise' | 'recall';

/** The colours a lit cell can have. They are shown by the component with theme colours. */
const CELL_COLOURS = ['blue', 'green', 'orange', 'purple', 'red'] as const;

export interface BlitzRules {
  /** The level that has to be cleared to win. */
  goalLevel: number;
  /** The grid is this many cells wide and tall. */
  gridSize: number;
  /** How long the pattern is shown, in seconds. */
  memoriseSeconds: number;
  /** How many cells are lit on the first level. */
  startCells: number;
}

export interface BlitzState {
  /** The colour of every lit cell, by cell index. */
  colours: Readonly<Record<number, CellColour>>;
  difficulty: Difficulty;
  /** The highest level that has been cleared. Zero before the first. */
  highestLevel: number;
  /** Whether the goal level was cleared. */
  isWon: boolean;
  level: number;
  lives: number;
  /** The cells that were lit, as indexes counting row by row from the top left. */
  pattern: readonly number[];
  phase: Phase;
  score: number;
  seed: number;
  /** The lit cells the player has found so far. */
  selected: readonly number[];
}

export type CellColour = (typeof CELL_COLOURS)[number];

export const RULES: Record<Difficulty, BlitzRules> = {
  easy: { goalLevel: 6, gridSize: 4, memoriseSeconds: 4, startCells: 3 },
  hard: { goalLevel: 10, gridSize: 5, memoriseSeconds: 3, startCells: 5 },
  medium: { goalLevel: 8, gridSize: 4, memoriseSeconds: 3, startCells: 4 },
};

export const START_LIVES = 3;
export const COUNTDOWN_SECONDS = 3;
export const POINTS_PER_CELL = 10;
export const POINTS_PER_LEVEL = 20;
export const POINTS_PER_SECOND_LEFT = 2;

/** The longest share of the grid that may be lit, so that there are always dark cells to avoid. */
const MAXIMUM_LIT_SHARE = 0.6;

/** The countdown is over and the pattern appears. */
export function beginMemorise(state: BlitzState): BlitzState {
  return state.phase === 'countdown' ? { ...state, phase: 'memorise' } : state;
}

/** The pattern is hidden and the player has to find the lit cells. */
export function beginRecall(state: BlitzState): BlitzState {
  return state.phase === 'memorise' ? { ...state, phase: 'recall' } : state;
}

/** How many cells are lit on a level. */
export function cellsForLevel(difficulty: Difficulty, level: number): number {
  const { gridSize, startCells } = RULES[difficulty];
  const maximum = Math.floor(gridSize * gridSize * MAXIMUM_LIT_SHARE);

  return Math.min(startCells + level - 1, maximum);
}

export function createGame(difficulty: Difficulty, seed: number): BlitzState {
  return buildLevel(
    {
      colours: {},
      difficulty,
      highestLevel: 0,
      isWon: false,
      level: 1,
      lives: START_LIVES,
      pattern: [],
      phase: 'countdown',
      score: 0,
      seed,
      selected: [],
    },
    1
  );
}

/** The lit cells that the player missed, once a level has failed. */
export function missedCells(state: BlitzState): number[] {
  return state.pattern.filter((cell) => !state.selected.includes(cell));
}

/** Moves on after a cleared level or a failed one. A failed level is played again with a new pattern. */
export function nextLevel(state: BlitzState): BlitzState {
  if (state.phase === 'cleared') return buildLevel(state, state.level + 1);
  if (state.phase === 'failed') return buildLevel(state, state.level);

  return state;
}

/** Where a cell index sits in the grid, counting from 1. */
export function positionOf(cell: number, gridSize: number): { column: number; row: number } {
  return { column: (cell % gridSize) + 1, row: Math.floor(cell / gridSize) + 1 };
}

/** How long the player has to recall the pattern, in seconds. */
export function recallSeconds(cellCount: number): number {
  return 4 + cellCount * 2;
}

/**
 * The player taps a cell. A lit cell is found and scores points. A dark cell is a mistake: the level
 * is failed and a life is lost. Tapping a cell that was already found does nothing.
 */
export function selectCell(state: BlitzState, cell: number, secondsLeft: number): BlitzState {
  if (state.phase !== 'recall' || state.selected.includes(cell)) return state;
  if (!state.pattern.includes(cell)) return failLevel(state);

  const selected = [...state.selected, cell];
  const found = { ...state, score: state.score + POINTS_PER_CELL, selected };
  if (selected.length < state.pattern.length) return found;

  const bonus =
    POINTS_PER_LEVEL * state.level + Math.max(0, Math.floor(secondsLeft)) * POINTS_PER_SECOND_LEFT;

  const isWon = state.level >= RULES[state.difficulty].goalLevel;

  return {
    ...found,
    highestLevel: state.level,
    isWon,
    phase: isWon ? 'finished' : 'cleared',
    score: found.score + bonus,
  };
}

/** The recall time ran out. */
export function timeUp(state: BlitzState): BlitzState {
  return state.phase === 'recall' ? failLevel(state) : state;
}

/** Lights a new random pattern for a level. */
function buildLevel(state: BlitzState, level: number): BlitzState {
  const { gridSize } = RULES[state.difficulty];
  const cellCount = cellsForLevel(state.difficulty, level);
  const available = Array.from({ length: gridSize * gridSize }, (_, index) => index);
  const pattern: number[] = [];
  const colours: Record<number, CellColour> = {};
  let seed = state.seed;

  while (pattern.length < cellCount) {
    const cellDraw = drawIntegerFromSeed(seed, 0, available.length);
    const colourDraw = drawIntegerFromSeed(cellDraw.nextSeed, 0, CELL_COLOURS.length);
    seed = colourDraw.nextSeed;
    const [cell] = available.splice(cellDraw.value, 1);
    if (cell === undefined) break;
    pattern.push(cell);
    colours[cell] = CELL_COLOURS[colourDraw.value] ?? CELL_COLOURS[0];
  }

  return {
    ...state,
    colours,
    level,
    pattern: pattern.sort((first, second) => first - second),
    phase: 'countdown',
    seed,
    selected: [],
  };
}

function failLevel(state: BlitzState): BlitzState {
  const lives = state.lives - 1;

  return { ...state, lives, phase: lives <= 0 ? 'finished' : 'failed' };
}
