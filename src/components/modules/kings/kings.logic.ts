export const GRID_SIZES = [5, 6, 7, 8, 9] as const;
export type GridSize = (typeof GRID_SIZES)[number];
export const DEFAULT_GRID_SIZE: GridSize = 6;

/** What a cell shows: nothing, a dot for "no king here", or a king. */
export type Mark = 'empty' | 'king' | 'note';
export const NEXT_MARK: Record<Mark, Mark> = { empty: 'note', king: 'empty', note: 'king' };

export interface Puzzle {
  /** The region of each cell, by cell index. There is one region for each row. */
  regions: number[];
  size: number;
  /** The column of the king in each row. */
  solution: number[];
}

/** How many times a new puzzle is tried, to find one with a single solution. */
const UNIQUE_ATTEMPTS = 20;

/** How many cells may be handed to another region while removing other solutions. */
const REPAIR_STEPS = 60;

const NO_REGION = -1;

export const indexOf = (size: number, row: number, column: number): number => row * size + column;

/** Whether two cells touch, even at a corner. */
export const touches = (size: number, first: number, second: number): boolean =>
  first !== second &&
  Math.abs(Math.floor(first / size) - Math.floor(second / size)) <= 1 &&
  Math.abs((first % size) - (second % size)) <= 1;

/** One king in each row, with no two in neighbouring rows in neighbouring columns. */
function randomKingColumns(size: number, random: () => number): number[] {
  const columns: number[] = [];
  const used = new Set<number>();
  const place = (row: number): boolean => {
    if (row === size) return true;
    const options = Array.from({ length: size }, (_, column) => column)
      .filter(
        (column) =>
          !used.has(column) && (row === 0 || Math.abs(column - (columns[row - 1] as number)) > 1)
      )
      .sort(() => random() - 0.5);
    for (const column of options) {
      columns.push(column);
      used.add(column);
      if (place(row + 1)) return true;
      columns.pop();
      used.delete(column);
    }
    return false;
  };
  place(0);
  return columns;
}

const neighboursOf = (size: number, cell: number): number[] => {
  const row = Math.floor(cell / size);
  const column = cell % size;
  return [
    [row - 1, column],
    [row + 1, column],
    [row, column - 1],
    [row, column + 1],
  ]
    .filter(
      ([nextRow, nextColumn]) =>
        (nextRow as number) >= 0 &&
        (nextRow as number) < size &&
        (nextColumn as number) >= 0 &&
        (nextColumn as number) < size
    )
    .map(([nextRow, nextColumn]) => indexOf(size, nextRow as number, nextColumn as number));
};

export interface Conflicts {
  /** Cells holding a king that breaks a rule. */
  cells: Set<number>;
}

/**
 * Picks a legal placement of kings first and grows the regions around it, so the puzzle can always
 * be solved. Then it reshapes the regions until that placement is the only one. If that does not
 * work out, it tries again with new regions, and in the end settles for a puzzle with a few
 * solutions, because any legal placement wins.
 */
export function createPuzzle(size: number, random: () => number = Math.random): Puzzle {
  let puzzle: null | Puzzle = null;
  for (let attempt = 0; attempt < UNIQUE_ATTEMPTS; attempt++) {
    const solution = randomKingColumns(size, random);
    puzzle = { regions: growRegions(size, solution, random), size, solution };
    if (removeOtherSolutions(puzzle, random)) return puzzle;
  }
  return puzzle as Puzzle;
}

/** The kings that share a row, a column or a region with another king, or touch one. */
export function findConflicts(marks: readonly Mark[], puzzle: Puzzle): Conflicts {
  const kings = marks.flatMap((mark, cell) => (mark === 'king' ? [cell] : []));
  const cells = new Set<number>();
  for (const first of kings) {
    for (const second of kings) {
      if (first === second) continue;
      const sameRow = Math.floor(first / puzzle.size) === Math.floor(second / puzzle.size);
      const sameColumn = first % puzzle.size === second % puzzle.size;
      const sameRegion = puzzle.regions[first] === puzzle.regions[second];
      if (sameRow || sameColumn || sameRegion || touches(puzzle.size, first, second)) {
        cells.add(first);
      }
    }
  }
  return { cells };
}

/** A cell from the solution that does not hold a king yet, from the top row down. */
export function findHint(marks: readonly Mark[], puzzle: Puzzle): null | number {
  for (let row = 0; row < puzzle.size; row++) {
    const cell = indexOf(puzzle.size, row, puzzle.solution[row] as number);
    if (marks[cell] !== 'king') return cell;
  }
  return null;
}

/** Every placement of kings that follows the rules, counting no further than `limit`. */
export function findSolutions(regions: readonly number[], size: number, limit: number): number[][] {
  const usedColumns = new Set<number>();
  const usedRegions = new Set<number>();
  const columns: number[] = [];
  const found: number[][] = [];
  const place = (row: number) => {
    if (found.length >= limit) return;
    if (row === size) {
      found.push([...columns]);
      return;
    }
    for (let column = 0; column < size; column++) {
      const region = regions[indexOf(size, row, column)] as number;
      if (usedColumns.has(column) || usedRegions.has(region)) continue;
      if (row > 0 && Math.abs(column - (columns[row - 1] as number)) <= 1) continue;
      columns.push(column);
      usedColumns.add(column);
      usedRegions.add(region);
      place(row + 1);
      columns.pop();
      usedColumns.delete(column);
      usedRegions.delete(region);
    }
  };
  place(0);
  return found;
}

/** Every row has a king and no king breaks a rule. */
export function isSolved(marks: readonly Mark[], puzzle: Puzzle): boolean {
  const kingCount = marks.filter((mark) => mark === 'king').length;
  return kingCount === puzzle.size && findConflicts(marks, puzzle).cells.size === 0;
}

/** Grows one region from each king, one cell at a time, until the grid is full. */
function growRegions(size: number, columns: readonly number[], random: () => number): number[] {
  const regions = Array<number>(size * size).fill(NO_REGION);
  columns.forEach((column, row) => {
    regions[indexOf(size, row, column)] = row;
  });
  for (let unassigned = size * size - size; unassigned > 0; unassigned--) {
    const growths = regions.flatMap((region, cell) =>
      region === NO_REGION
        ? []
        : neighboursOf(size, cell)
            .filter((neighbour) => regions[neighbour] === NO_REGION)
            .map((neighbour) => ({ neighbour, region }))
    );
    const growth = growths[Math.floor(random() * growths.length)] as (typeof growths)[number];
    regions[growth.neighbour] = growth.region;
  }
  return regions;
}

/**
 * Removes other solutions by handing a cell of the other solution to a neighbouring region.
 * The wanted solution keeps working, because only cells without a wanted king are moved.
 */
function removeOtherSolutions(puzzle: Puzzle, random: () => number): boolean {
  const { regions, size, solution } = puzzle;
  const wantedCells = new Set(solution.map((column, row) => indexOf(size, row, column)));
  for (let step = 0; step < REPAIR_STEPS; step++) {
    const [first, second] = findSolutions(regions, size, 2);
    if (!second) return true;
    const other = first?.every((column, row) => column === solution[row])
      ? second
      : (first as number[]);
    const moves = other.flatMap((column, row) => {
      const cell = indexOf(size, row, column);
      if (wantedCells.has(cell)) return [];
      return neighboursOf(size, cell)
        .filter(
          (neighbour) =>
            regions[neighbour] !== regions[cell] &&
            staysConnected(regions, size, regions[cell] as number, cell)
        )
        .map((neighbour) => ({ cell, region: regions[neighbour] as number }));
    });
    if (moves.length === 0) return false;
    const move = moves[Math.floor(random() * moves.length)] as (typeof moves)[number];
    regions[move.cell] = move.region;
  }
  return false;
}

/** Whether the cells of a region still touch each other when one cell is taken out of it. */
function staysConnected(regions: readonly number[], size: number, region: number, without: number) {
  const cells = regions.flatMap((other, cell) =>
    other === region && cell !== without ? [cell] : []
  );
  if (cells.length === 0) return false;
  const reached = new Set([cells[0] as number]);
  const queue = [cells[0] as number];
  while (queue.length > 0) {
    for (const neighbour of neighboursOf(size, queue.shift() as number)) {
      if (!reached.has(neighbour) && regions[neighbour] === region && neighbour !== without) {
        reached.add(neighbour);
        queue.push(neighbour);
      }
    }
  }
  return reached.size === cells.length;
}
