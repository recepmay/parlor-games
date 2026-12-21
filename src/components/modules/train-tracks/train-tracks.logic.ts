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
  /**
   * The track from the entry cell to the exit cell, by cell index. A cell where the track crosses
   * itself is in the list twice.
   */
  solution: number[];
}

export type Side = 'bottom' | 'left' | 'right' | 'top';

/** What a track has to be like: how long, and how often it turns. */
interface TrackGoal {
  allowsCrossings: boolean;
  maximumTurns: number;
  minimumCrossings: number;
  minimumLength: number;
  minimumTurns: number;
}

export const GRID_SIZES = [5, 6, 7, 8, 9] as const;
export type GridSize = (typeof GRID_SIZES)[number];
export const DEFAULT_GRID_SIZE: GridSize = 6;

interface Setup {
  /** Whether the track may cross itself, going straight over a straight piece of its own track. */
  allowsCrossings: boolean;
  /** The share of the track that is already on the board when the puzzle starts. */
  givenShare: number;
  /** The most turns the track may take. */
  maximumTurns: number;
  /** How many crossings the track should have at least, as a multiple of the grid size. */
  minimumCrossingsPerSize: number;
  /** How long the track should be at least, as a multiple of the grid size. */
  minimumLengthPerSize: number;
  /** How many turns the track should take at least, as a multiple of the grid size. */
  minimumTurnsPerSize: number;
}

/**
 * Easy tracks are mostly long straight runs with a couple of turns. Medium ones turn a few more
 * times. Hard ones wind through the whole grid, cross over themselves, and show less of the track
 * at the start.
 */
export const SETUPS: Record<Difficulty, Setup> = {
  easy: {
    allowsCrossings: false,
    givenShare: 0.4,
    maximumTurns: 4,
    minimumCrossingsPerSize: 0,
    minimumLengthPerSize: 1,
    minimumTurnsPerSize: 0.3,
  },
  hard: {
    allowsCrossings: true,
    givenShare: 0.06,
    maximumTurns: Infinity,
    minimumCrossingsPerSize: 0.25,
    minimumLengthPerSize: 1.7,
    minimumTurnsPerSize: 1.2,
  },
  medium: {
    allowsCrossings: false,
    givenShare: 0.2,
    maximumTurns: 7,
    minimumCrossingsPerSize: 0,
    minimumLengthPerSize: 1.3,
    minimumTurnsPerSize: 0.7,
  },
};

/** The chance that a search tries to go straight on before it tries to turn, on tracks with few turns. */
const GO_STRAIGHT_FIRST_CHANCE = 0.6;

/** How many steps one search for a track may take before it starts over. */
const SEARCH_BUDGET = 4000;
const ATTEMPTS_PER_TARGET = 25;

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

/**
 * How many pieces of a track are curves. The track enters from the left and leaves to the right, so
 * the first and last pieces are curves when the track does not start and end by going right.
 */
export function countTurns(puzzle: Puzzle): number {
  const headings: Side[] = ['right'];
  puzzle.solution.forEach((cell, index) => {
    const next = puzzle.solution[index + 1];
    const step = adjacentCells(puzzle.size, cell).find((neighbour) => neighbour.cell === next);
    if (step) headings.push(step.side);
  });
  headings.push('right');
  return headings.filter((heading, index) => index > 0 && heading !== headings[index - 1]).length;
}

/** Whether the track crosses itself somewhere. */
export const hasCrossings = (puzzle: Puzzle): boolean =>
  new Set(puzzle.solution).size < puzzle.solution.length;

/** How many cells of track the puzzle has, counting a crossing once. */
export const trackTotal = (puzzle: Puzzle): number => new Set(puzzle.solution).size;

/** The cell the track enters through the left edge. */
export const entryCell = (puzzle: Puzzle): number => cellOf(puzzle.size, puzzle.entryRow, 0);

/** The cell the track leaves through the right edge. */
export const exitCell = (puzzle: Puzzle): number =>
  cellOf(puzzle.size, puzzle.exitRow, puzzle.size - 1);

/** One step of the search: the cells it adds to the track, and the direction it ends up heading. */
interface Move {
  cells: number[];
  crossings: number;
  heading: Side;
  turns: number;
}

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
  const entryRow = Math.floor(random() * size);
  const exitRow = Math.floor(random() * size);

  // Ask for the full target first, then settle for a little less until a track is found.
  let solution: null | number[] = null;
  for (let relaxation = 0; relaxation <= size * 2 && solution === null; relaxation++) {
    // Crossings are the first thing to give up when no track with them can be found.
    const wantedCrossings = Math.floor(size * setup.minimumCrossingsPerSize);
    const goal: TrackGoal = {
      allowsCrossings: setup.allowsCrossings,
      maximumTurns: setup.maximumTurns,
      minimumCrossings: relaxation < size ? wantedCrossings : 0,
      minimumLength: Math.max(size, Math.round(size * setup.minimumLengthPerSize) - relaxation),
      minimumTurns: Math.max(0, Math.round(size * setup.minimumTurnsPerSize) - relaxation),
    };
    for (let attempt = 0; attempt < ATTEMPTS_PER_TARGET && solution === null; attempt++) {
      solution = searchTrack(size, entryRow, exitRow, goal, random);
    }
  }
  const track = solution ?? straightTrack(size, entryRow, exitRow);

  const rowClues = Array<number>(size).fill(0);
  const columnClues = Array<number>(size).fill(0);
  for (const cell of new Set(track)) {
    rowClues[rowOf(size, cell)] = (rowClues[rowOf(size, cell)] ?? 0) + 1;
    columnClues[columnOf(size, cell)] = (columnClues[columnOf(size, cell)] ?? 0) + 1;
  }

  const ends = [track[0] as number, track[track.length - 1] as number];
  const cells = [...new Set(track)];
  const inside = shuffle(
    cells.filter((cell) => !ends.includes(cell)),
    random
  );
  const givenInside = inside.slice(0, Math.round(cells.length * setup.givenShare));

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
 * and every row and column holds exactly its number of cells. A cell with track on all four sides
 * is a crossing: the line goes straight over it, and has to come through it twice.
 */
export function isSolved(marks: readonly Mark[], puzzle: Puzzle): boolean {
  const { size } = puzzle;
  const countsMatch =
    puzzle.rowClues.every((clue, row) => countInRow(marks, size, row) === clue) &&
    puzzle.columnClues.every((clue, column) => countInColumn(marks, size, column) === clue);
  if (!countsMatch || marks[entryCell(puzzle)] !== 'track') return false;

  const trackCount = marks.filter((mark) => mark === 'track').length;
  const visits = new Map<number, number>([[entryCell(puzzle), 1]]);
  let previous = -1;
  let current = entryCell(puzzle);
  while (current !== exitCell(puzzle)) {
    const neighbours = trackNeighbours(marks, size, current);
    const next =
      neighbours.length === 4
        ? straightAhead(size, previous, current)
        : onwardFrom(neighbours, previous);
    if (next === null) return false;

    const timesVisited = (visits.get(next) ?? 0) + 1;
    const isCrossing = trackNeighbours(marks, size, next).length === 4;
    if (timesVisited > (isCrossing ? 2 : 1)) return false;
    visits.set(next, timesVisited);
    previous = current;
    current = next;
  }
  const beyondExit = trackNeighbours(marks, size, current).filter((cell) => cell !== previous);
  return beyondExit.length === 0 && visits.size === trackCount;
}

/** What a tap does to a cell: empty, then track, then a cross, then empty again. */
export function nextMark(mark: Mark): Mark {
  if (mark === 'empty') return 'track';
  return mark === 'track' ? 'cross' : 'empty';
}

/**
 * The sides a piece that is part of the solution reaches: towards the cells before and after it,
 * every time the track passes through it.
 */
export function solutionSides(puzzle: Puzzle, cell: number): Side[] {
  const reached = new Set<number>();
  puzzle.solution.forEach((visited, index) => {
    if (visited !== cell) return;
    for (const neighbour of [puzzle.solution[index - 1], puzzle.solution[index + 1]]) {
      if (neighbour !== undefined) reached.add(neighbour);
    }
  });
  const sides = adjacentCells(puzzle.size, cell)
    .filter((neighbour) => reached.has(neighbour.cell))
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

/** The only cell to go on to when the piece has a single way on, apart from the one it came from. */
function onwardFrom(neighbours: readonly number[], previous: number): null | number {
  const onward = neighbours.filter((cell) => cell !== previous);
  return onward.length === 1 ? (onward[0] as number) : null;
}

/**
 * Looks for a track that meets the goal by walking from the entry and backing up at dead ends. A
 * step may only go to a cell whose only track neighbour is the one it came from. When crossings
 * are allowed, a step may also go straight over a straight piece of the track laid so far.
 */
function searchTrack(
  size: number,
  entryRow: number,
  exitRow: number,
  goal: TrackGoal,
  random: () => number
): null | number[] {
  const start = cellOf(size, entryRow, 0);
  const finish = cellOf(size, exitRow, size - 1);
  const path = [start];
  const occupied = new Set(path);
  const prefersStraight = goal.maximumTurns !== Infinity;
  let steps = 0;

  const neighbourOf = (cell: number, side: Side): null | number =>
    adjacentCells(size, cell).find((neighbour) => neighbour.side === side)?.cell ?? null;

  const touchingCells = (cell: number): number[] =>
    adjacentCells(size, cell)
      .filter((neighbour) => occupied.has(neighbour.cell))
      .map((neighbour) => neighbour.cell);

  /** A piece of the track that goes straight through its cell, across the given direction. */
  const isStraightAcross = (cell: number, side: Side): boolean => {
    const index = path.indexOf(cell);
    const before = path[index - 1];
    const after = path[index + 1];
    if (
      index <= 0 ||
      before === undefined ||
      after === undefined ||
      path.lastIndexOf(cell) !== index
    ) {
      return false;
    }
    const axisSides = adjacentCells(size, cell)
      .filter((neighbour) => neighbour.cell === before || neighbour.cell === after)
      .map((neighbour) => neighbour.side);
    const isHorizontal = axisSides.every((axisSide) => axisSide === 'left' || axisSide === 'right');
    const isVertical = axisSides.every((axisSide) => axisSide === 'bottom' || axisSide === 'top');
    const isCrossingHorizontal = side === 'left' || side === 'right';
    return axisSides.length === 2 && (isCrossingHorizontal ? isVertical : isHorizontal);
  };

  const movesFrom = (current: number, heading: Side, turns: number, crossings: number): Move[] => {
    const moves: Move[] = [];
    for (const neighbour of adjacentCells(size, current)) {
      const turnsAfter = turns + Number(neighbour.side !== heading);
      const touching = touchingCells(neighbour.cell);

      if (!occupied.has(neighbour.cell) && touching.length === 1) {
        moves.push({
          cells: [neighbour.cell],
          crossings,
          heading: neighbour.side,
          turns: turnsAfter,
        });
        continue;
      }

      // Going over a straight piece: the cell before it, the piece itself, and the cell after it.
      const crossed = goal.allowsCrossings ? neighbourOf(neighbour.cell, neighbour.side) : null;
      const after = crossed === null ? null : neighbourOf(crossed, neighbour.side);
      if (
        crossed === null ||
        after === null ||
        occupied.has(neighbour.cell) ||
        occupied.has(after) ||
        neighbour.cell === finish ||
        touching.length !== 2 ||
        !touching.includes(current) ||
        !touching.includes(crossed) ||
        !isStraightAcross(crossed, neighbour.side) ||
        touchingCells(after).length !== 1
      ) {
        continue;
      }
      moves.push({
        cells: [neighbour.cell, crossed, after],
        crossings: crossings + 1,
        heading: neighbour.side,
        turns: turnsAfter,
      });
    }
    return moves;
  };

  /** The track enters from the left and leaves to the right, so those directions count as well. */
  const walk = (heading: Side, turns: number, crossings: number): boolean => {
    const current = path[path.length - 1] as number;
    if (current === finish) return true;
    if (steps++ > SEARCH_BUDGET) return false;

    const moves = shuffle(movesFrom(current, heading, turns, crossings), random);
    if (prefersStraight && random() < GO_STRAIGHT_FIRST_CHANCE) {
      moves.sort(
        (first, second) => Number(second.heading === heading) - Number(first.heading === heading)
      );
    }

    for (const move of moves) {
      if (move.turns > goal.maximumTurns) continue;
      const last = move.cells[move.cells.length - 1] as number;
      if (move.cells.slice(0, -1).includes(finish)) continue;
      if (last === finish) {
        const totalTurns = move.turns + Number(move.heading !== 'right');
        const isGoalMet =
          path.length + move.cells.length >= goal.minimumLength &&
          totalTurns >= goal.minimumTurns &&
          totalTurns <= goal.maximumTurns &&
          move.crossings >= goal.minimumCrossings;
        if (!isGoalMet) continue;
      }

      const added = move.cells.filter((cell) => !occupied.has(cell));
      path.push(...move.cells);
      for (const cell of added) occupied.add(cell);
      if (walk(move.heading, move.turns, move.crossings)) return true;
      path.length -= move.cells.length;
      for (const cell of added) occupied.delete(cell);
    }
    return false;
  };

  return walk('right', 0, 0) ? path : null;
}

/** The cell on the other side of a crossing from the one the track came from. */
function straightAhead(size: number, previous: number, crossing: number): null | number {
  if (previous < 0) return null;
  const row = 2 * rowOf(size, crossing) - rowOf(size, previous);
  const column = 2 * columnOf(size, crossing) - columnOf(size, previous);
  const isInside = row >= 0 && row < size && column >= 0 && column < size;
  return isInside ? cellOf(size, row, column) : null;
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
