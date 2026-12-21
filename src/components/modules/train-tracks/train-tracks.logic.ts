import type { Difficulty } from '@/types/game';

import { shuffle } from '@/libraries/utilities/random';

/** What the player has put in a cell: nothing, a piece of track, or a cross for "no track here". */
export type Mark = 'cross' | 'empty' | 'track';

export interface Puzzle {
  /** How many cells of track each column holds. */
  columnClues: number[];
  /** The row of the cell the track enters through the left edge of the board. */
  entryRow: number;
  /** The row of the cell the track leaves through the right edge of the board. */
  exitRow: number;
  /** Cells that start on the board as track and cannot be changed, by cell index. */
  givens: number[];
  /** How many cells of track each row holds. */
  rowClues: number[];
  size: number;
  /** The track from the entry cell to the exit cell, by cell index. */
  solution: number[];
}

export type Side = 'bottom' | 'left' | 'right' | 'top';

export const GRID_SIZES = [5, 6, 7, 8, 9] as const;
export type GridSize = (typeof GRID_SIZES)[number];
export const DEFAULT_GRID_SIZE: GridSize = 6;

interface Setup {
  /** The share of the track that is already on the board when the puzzle starts. */
  givenShare: number;
  /** How long the track should be, as a multiple of the grid size. */
  lengthPerSize: number;
}

/** Harder levels have a longer, windier track and show less of it at the start. */
export const SETUPS: Record<Difficulty, Setup> = {
  easy: { givenShare: 0.4, lengthPerSize: 1.4 },
  hard: { givenShare: 0.06, lengthPerSize: 2 },
  medium: { givenShare: 0.2, lengthPerSize: 1.7 },
};

/** How many steps one search for a track may take before it starts over. */
const SEARCH_BUDGET = 4000;
const ATTEMPTS_PER_LENGTH = 25;

const SIDE_OFFSETS: readonly { column: number; row: number; side: Side }[] = [
  { column: 0, row: -1, side: 'top' },
  { column: 1, row: 0, side: 'right' },
  { column: 0, row: 1, side: 'bottom' },
  { column: -1, row: 0, side: 'left' },
];

export const cellOf = (size: number, row: number, column: number): number => row * size + column;
export const rowOf = (size: number, cell: number): number => Math.floor(cell / size);
export const columnOf = (size: number, cell: number): number => cell % size;

/** The cells next to this one inside the grid, with the side they are on. */
export function adjacentCells(size: number, cell: number): { cell: number; side: Side }[] {
  const row = rowOf(size, cell);
  const column = columnOf(size, cell);
  return SIDE_OFFSETS.flatMap((offset) => {
    const nextRow = row + offset.row;
    const nextColumn = column + offset.column;
    const isInside = nextRow >= 0 && nextRow < size && nextColumn >= 0 && nextColumn < size;
    return isInside ? [{ cell: cellOf(size, nextRow, nextColumn), side: offset.side }] : [];
  });
}

/** The cell the track enters through the left edge. */
export const entryCell = (puzzle: Puzzle): number => cellOf(puzzle.size, puzzle.entryRow, 0);

/** The cell the track leaves through the right edge. */
export const exitCell = (puzzle: Puzzle): number =>
  cellOf(puzzle.size, puzzle.exitRow, puzzle.size - 1);

export function countInColumn(marks: readonly Mark[], size: number, column: number): number {
  return marks.filter((mark, cell) => mark === 'track' && columnOf(size, cell) === column).length;
}

export function countInRow(marks: readonly Mark[], size: number, row: number): number {
  return marks.filter((mark, cell) => mark === 'track' && rowOf(size, cell) === row).length;
}

/** The marks a new board starts with: the given cells are track. */
export function createMarks(puzzle: Puzzle): Mark[] {
  const marks = Array<Mark>(puzzle.size * puzzle.size).fill('empty');
  for (const cell of puzzle.givens) marks[cell] = 'track';
  return marks;
}

/**
 * Lays a random track from the left edge to the right edge and puts the number of track cells of
 * every row and column on the sides. The track never touches itself, so a piece of track always
 * connects to every track cell next to it, and the pieces can be drawn from the cells alone.
 */
export function createPuzzle(
  size: number,
  difficulty: Difficulty,
  random: () => number = Math.random
): Puzzle {
  const setup = SETUPS[difficulty];
  const wantedLength = Math.round(size * setup.lengthPerSize);
  const entryRow = Math.floor(random() * size);
  const exitRow = Math.floor(random() * size);

  let solution: null | number[] = null;
  for (let length = wantedLength; length >= size && solution === null; length--) {
    for (let attempt = 0; attempt < ATTEMPTS_PER_LENGTH && solution === null; attempt++) {
      solution = searchTrack(size, entryRow, exitRow, length, random);
    }
  }
  const track = solution ?? straightTrack(size, entryRow, exitRow);

  const rowClues = Array<number>(size).fill(0);
  const columnClues = Array<number>(size).fill(0);
  for (const cell of track) {
    rowClues[rowOf(size, cell)] = (rowClues[rowOf(size, cell)] ?? 0) + 1;
    columnClues[columnOf(size, cell)] = (columnClues[columnOf(size, cell)] ?? 0) + 1;
  }

  const ends = [track[0] as number, track[track.length - 1] as number];
  const inside = shuffle(track.slice(1, -1), random);
  const givenInside = inside.slice(0, Math.round(track.length * setup.givenShare));

  return {
    columnClues,
    entryRow,
    exitRow,
    givens: [...ends, ...givenInside],
    rowClues,
    size,
    solution: track,
  };
}

/** The cell to change to help: a wrong piece of track to take away, or a missing one to lay. */
export function findHint(
  marks: readonly Mark[],
  puzzle: Puzzle
): null | { cell: number; mark: Mark } {
  const wanted = new Set(puzzle.solution);
  const wrongCell = marks.findIndex((mark, cell) => mark === 'track' && !wanted.has(cell));
  if (wrongCell >= 0) return { cell: wrongCell, mark: 'empty' };
  const missingCell = puzzle.solution.find((cell) => marks[cell] !== 'track');
  return missingCell === undefined ? null : { cell: missingCell, mark: 'track' };
}

/**
 * The track is one unbroken line from the entry cell to the exit cell that uses every track cell,
 * and every row and column holds exactly its number of cells.
 */
export function isSolved(marks: readonly Mark[], puzzle: Puzzle): boolean {
  const { size } = puzzle;
  const trackCount = marks.filter((mark) => mark === 'track').length;
  const countsMatch =
    puzzle.rowClues.every((clue, row) => countInRow(marks, size, row) === clue) &&
    puzzle.columnClues.every((clue, column) => countInColumn(marks, size, column) === clue);
  if (!countsMatch || marks[entryCell(puzzle)] !== 'track') return false;

  let previous = -1;
  let current = entryCell(puzzle);
  let visited = 1;
  while (current !== exitCell(puzzle)) {
    const onward = trackNeighbours(marks, size, current).filter((cell) => cell !== previous);
    if (onward.length !== 1 || visited >= trackCount) return false;
    previous = current;
    current = onward[0] as number;
    visited++;
  }
  const beyondExit = trackNeighbours(marks, size, current).filter((cell) => cell !== previous);
  return beyondExit.length === 0 && visited === trackCount;
}

/** What a tap does to a cell: empty, then track, then a cross, then empty again. */
export function nextMark(mark: Mark): Mark {
  if (mark === 'empty') return 'track';
  return mark === 'track' ? 'cross' : 'empty';
}

/** The sides a piece that is part of the solution reaches: towards the cells before and after it. */
export function solutionSides(puzzle: Puzzle, cell: number): Side[] {
  const index = puzzle.solution.indexOf(cell);
  const neighbours = [puzzle.solution[index - 1], puzzle.solution[index + 1]];
  const sides = adjacentCells(puzzle.size, cell)
    .filter((neighbour) => neighbours.includes(neighbour.cell))
    .map((neighbour) => neighbour.side);
  if (cell === entryCell(puzzle)) sides.push('left');
  if (cell === exitCell(puzzle)) sides.push('right');
  return sides;
}

/**
 * The sides of a track cell that its piece reaches: towards each track cell next to it, and out of
 * the board at the entry and the exit.
 */
export function trackSides(marks: readonly Mark[], puzzle: Puzzle, cell: number): Side[] {
  const sides = adjacentCells(puzzle.size, cell)
    .filter((neighbour) => marks[neighbour.cell] === 'track')
    .map((neighbour) => neighbour.side);
  if (cell === entryCell(puzzle)) sides.push('left');
  if (cell === exitCell(puzzle)) sides.push('right');
  return sides;
}

/**
 * Looks for a track of at least `minimumLength` cells by walking from the entry and backing up at
 * dead ends. A step may only go to a cell whose only track neighbour is the one it came from.
 */
function searchTrack(
  size: number,
  entryRow: number,
  exitRow: number,
  minimumLength: number,
  random: () => number
): null | number[] {
  const start = cellOf(size, entryRow, 0);
  const finish = cellOf(size, exitRow, size - 1);
  const path = [start];
  const occupied = new Set(path);
  let steps = 0;

  const walk = (): boolean => {
    const current = path[path.length - 1] as number;
    if (current === finish) return path.length >= minimumLength;
    if (steps++ > SEARCH_BUDGET) return false;

    for (const neighbour of shuffle(adjacentCells(size, current), random)) {
      const touching = adjacentCells(size, neighbour.cell).filter((next) =>
        occupied.has(next.cell)
      );
      const isFree = !occupied.has(neighbour.cell) && touching.length === 1;
      const endsTooSoon = neighbour.cell === finish && path.length + 1 < minimumLength;
      if (!isFree || endsTooSoon) continue;

      path.push(neighbour.cell);
      occupied.add(neighbour.cell);
      if (walk()) return true;
      path.pop();
      occupied.delete(neighbour.cell);
    }
    return false;
  };

  return walk() ? path : null;
}

/** A track straight across a row, then up or down the last column: always possible. */
function straightTrack(size: number, entryRow: number, exitRow: number): number[] {
  const across = Array.from({ length: size }, (_, column) => cellOf(size, entryRow, column));
  const step = exitRow >= entryRow ? 1 : -1;
  const along: number[] = [];
  for (let row = entryRow + step; row !== exitRow + step && entryRow !== exitRow; row += step) {
    along.push(cellOf(size, row, size - 1));
  }
  return [...across, ...along];
}

function trackNeighbours(marks: readonly Mark[], size: number, cell: number): number[] {
  return adjacentCells(size, cell)
    .filter((neighbour) => marks[neighbour.cell] === 'track')
    .map((neighbour) => neighbour.cell);
}
