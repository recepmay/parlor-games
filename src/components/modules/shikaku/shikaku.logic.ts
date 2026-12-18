import type { Difficulty } from '@/types/game';

export interface Puzzle {
  /** The number in each cell that has one, by cell index. */
  clues: Map<number, number>;
  size: number;
  /** One way to solve the puzzle. */
  solution: Rect[];
}

export interface Rect {
  height: number;
  left: number;
  top: number;
  width: number;
}

export const GRID_SIZES = [5, 6, 7, 8, 9, 10] as const;
export type GridSize = (typeof GRID_SIZES)[number];
export const DEFAULT_GRID_SIZE: GridSize = 6;

interface Setup {
  /** Pieces up to this area may stop being split. */
  largestKeptWhole: number;
  /** The chance that a piece small enough to keep whole is split again anyway. */
  splitChance: number;
}

/** Harder levels leave bigger rectangles, so the clues say less about where to cut. */
export const SETUPS: Record<Difficulty, Setup> = {
  easy: { largestKeptWhole: 6, splitChance: 0.5 },
  hard: { largestKeptWhole: 16, splitChance: 0.1 },
  medium: { largestKeptWhole: 10, splitChance: 0.3 },
};

const MINIMUM_AREA = 2;

export const areaOf = (rect: Rect): number => rect.width * rect.height;

export const indexOf = (size: number, row: number, column: number): number => row * size + column;

export function cellsOf(rect: Rect, size: number): number[] {
  const cells: number[] = [];
  for (let row = rect.top; row < rect.top + rect.height; row++) {
    for (let column = rect.left; column < rect.left + rect.width; column++) {
      cells.push(indexOf(size, row, column));
    }
  }
  return cells;
}

/** The rectangle with these two cells in opposite corners. */
export function rectBetween(size: number, firstCell: number, secondCell: number): Rect {
  const firstRow = Math.floor(firstCell / size);
  const firstColumn = firstCell % size;
  const secondRow = Math.floor(secondCell / size);
  const secondColumn = secondCell % size;
  return {
    height: Math.abs(firstRow - secondRow) + 1,
    left: Math.min(firstColumn, secondColumn),
    top: Math.min(firstRow, secondRow),
    width: Math.abs(firstColumn - secondColumn) + 1,
  };
}

export const sameRect = (first: Rect, second: Rect): boolean =>
  first.top === second.top &&
  first.left === second.left &&
  first.width === second.width &&
  first.height === second.height;

/**
 * Gives each rectangle a colour number below `colorCount`. Neighbouring rectangles never share a
 * colour, and a colour is only used again once every colour is taken, so while there are no more
 * rectangles than colours, every one of them looks different.
 */
export function assignColors(rects: readonly Rect[], colorCount: number): number[] {
  const uses = Array<number>(colorCount).fill(0);
  const assigned: number[] = [];
  rects.forEach((rect, index) => {
    const neighbourColors = new Set(
      rects.flatMap((other, otherIndex) =>
        otherIndex < index && touches(rect, other) ? [assigned[otherIndex] as number] : []
      )
    );
    const options = uses
      .map((count, color) => ({ color, count }))
      .filter((option) => !neighbourColors.has(option.color));
    const best = options.reduce((lowest, option) =>
      option.count < lowest.count ? option : lowest
    );
    uses[best.color] = (uses[best.color] ?? 0) + 1;
    assigned.push(best.color);
  });
  return assigned;
}

/** The clues inside a rectangle, as cell index and number. */
export function cluesIn(rect: Rect, puzzle: Puzzle): [number, number][] {
  return cellsOf(rect, puzzle.size).flatMap((cell) => {
    const clue = puzzle.clues.get(cell);
    return clue === undefined ? [] : [[cell, clue] as [number, number]];
  });
}

/**
 * Cuts the grid into rectangles and puts one number, the rectangle's area, in a random cell of each.
 * The cuts are the solution, so the puzzle can always be solved.
 */
export function createPuzzle(
  size: number,
  difficulty: Difficulty,
  random: () => number = Math.random
): Puzzle {
  const solution = partition(
    { height: size, left: 0, top: 0, width: size },
    SETUPS[difficulty],
    random
  );
  const clues = new Map<number, number>();
  for (const rect of solution) {
    const cells = cellsOf(rect, size);
    clues.set(cells[Math.floor(random() * cells.length)] as number, areaOf(rect));
  }
  return { clues, size, solution };
}

/** A rectangle of the solution that is not on the board yet, or null when all are. */
export function findHint(rects: readonly Rect[], puzzle: Puzzle): null | Rect {
  return puzzle.solution.find((wanted) => !rects.some((rect) => sameRect(rect, wanted))) ?? null;
}

/** A rectangle is right when it holds exactly one number and has that area. */
export function isRectRight(rect: Rect, puzzle: Puzzle): boolean {
  const inside = cluesIn(rect, puzzle);
  return inside.length === 1 && (inside[0] as [number, number])[1] === areaOf(rect);
}

/** Every cell is covered and every rectangle is right. */
export function isSolved(rects: readonly Rect[], puzzle: Puzzle): boolean {
  const covered = rects.reduce((total, rect) => total + areaOf(rect), 0);
  return covered === puzzle.size * puzzle.size && rects.every((rect) => isRectRight(rect, puzzle));
}

/** Adds a rectangle, taking away every rectangle it overlaps. */
export function placeRect(rects: readonly Rect[], rect: Rect, size: number): Rect[] {
  const covered = new Set(cellsOf(rect, size));
  const kept = rects.filter((other) => !cellsOf(other, size).some((cell) => covered.has(cell)));
  return [...kept, rect];
}

/** The rectangle covering this cell, if there is one. */
export function rectAt(rects: readonly Rect[], size: number, cell: number): Rect | undefined {
  return rects.find((rect) => cellsOf(rect, size).includes(cell));
}

/** Whether two rectangles share part of an edge, so they would be seen side by side. */
export function touches(first: Rect, second: Rect): boolean {
  const horizontalOverlap =
    first.left < second.left + second.width && second.left < first.left + first.width;
  const verticalOverlap =
    first.top < second.top + second.height && second.top < first.top + first.height;
  const sideBySide =
    (first.left + first.width === second.left || second.left + second.width === first.left) &&
    verticalOverlap;
  const stacked =
    (first.top + first.height === second.top || second.top + second.height === first.top) &&
    horizontalOverlap;
  return sideBySide || stacked;
}

function partition(rect: Rect, setup: Setup, random: () => number): Rect[] {
  const options = splitOptions(rect);
  const mayStop = areaOf(rect) <= setup.largestKeptWhole && random() >= setup.splitChance;
  if (options.length === 0 || mayStop) return [rect];
  const [first, second] = options[Math.floor(random() * options.length)] as [Rect, Rect];
  return [...partition(first, setup, random), ...partition(second, setup, random)];
}

/** Splits a rectangle in two along one line, with both pieces at least the minimum area. */
function splitOptions(rect: Rect): [Rect, Rect][] {
  const options: [Rect, Rect][] = [];
  for (let cut = 1; cut < rect.width; cut++) {
    const first = { ...rect, width: cut };
    const second = { ...rect, left: rect.left + cut, width: rect.width - cut };
    if (areaOf(first) >= MINIMUM_AREA && areaOf(second) >= MINIMUM_AREA)
      options.push([first, second]);
  }
  for (let cut = 1; cut < rect.height; cut++) {
    const first = { ...rect, height: cut };
    const second = { ...rect, height: rect.height - cut, top: rect.top + cut };
    if (areaOf(first) >= MINIMUM_AREA && areaOf(second) >= MINIMUM_AREA)
      options.push([first, second]);
  }
  return options;
}
