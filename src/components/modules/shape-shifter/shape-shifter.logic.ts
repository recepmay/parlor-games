import type { Difficulty } from '@/types/game';

import { drawIntegerFromSeed } from '@/libraries/utilities/game/seeded-random';

export interface Cell {
  column: number;
  row: number;
}

export interface Evaluation {
  isSolved: boolean;
  /** Cells that two pieces share. */
  overlapping: readonly Cell[];
  /** Cells inside the target that no piece covers. */
  uncovered: readonly Cell[];
}

export type Phase = 'finished' | 'playing' | 'solved' | 'timeUp';

export interface Piece {
  /** The cells of the piece before any turn, with the top-left corner of its bounding box at 0, 0. */
  cells: readonly Cell[];
  id: number;
  shape: ShapeName;
}

/** Where a piece lies: turned this many quarter turns clockwise, with its top-left corner at `origin`. */
export interface Placement {
  origin: Cell;
  quarterTurns: number;
}

export interface Puzzle {
  boardSize: number;
  pieces: readonly Piece[];
  /** One way to put the pieces together. The player may find another. */
  solution: Readonly<Record<number, Placement>>;
  /** The cells that have to be covered. */
  target: readonly Cell[];
}

export type ShapeName =
  | 'domino'
  | 'iTetromino'
  | 'iTromino'
  | 'lTetromino'
  | 'lTromino'
  | 'oTetromino'
  | 'sTetromino'
  | 'tTetromino';

export interface ShifterState {
  difficulty: Difficulty;
  hintsUsed: number;
  phase: Phase;
  /** Where the player has put pieces. A piece that is missing is still in the tray. */
  placements: Readonly<Record<number, Placement>>;
  puzzle: Puzzle;
  puzzleNumber: number;
  score: number;
  /** Whole seconds left on the clock of the current puzzle. */
  secondsLeft: number;
  seed: number;
  selectedId: null | number;
  solvedCount: number;
}

export const PUZZLES_PER_GAME = 5;
export const PUZZLES_TO_WIN = 3;
export const BASE_POINTS = 100;
const POINTS_PER_SECOND_LEFT = 2;
export const HINT_PENALTY = 25;
const GENERATION_ATTEMPTS = 200;

const SHAPES: Readonly<Record<ShapeName, readonly Cell[]>> = {
  domino: cellsOf([0, 0], [1, 0]),
  iTetromino: cellsOf([0, 0], [1, 0], [2, 0], [3, 0]),
  iTromino: cellsOf([0, 0], [1, 0], [2, 0]),
  lTetromino: cellsOf([0, 0], [0, 1], [0, 2], [1, 2]),
  lTromino: cellsOf([0, 0], [0, 1], [1, 1]),
  oTetromino: cellsOf([0, 0], [1, 0], [0, 1], [1, 1]),
  sTetromino: cellsOf([1, 0], [2, 0], [0, 1], [1, 1]),
  tTetromino: cellsOf([0, 0], [1, 0], [2, 0], [1, 1]),
};

const SHAPE_NAMES = Object.keys(SHAPES) as ShapeName[];

/** How many pieces each of the five puzzles has. */
export const PIECE_COUNTS: Record<Difficulty, readonly number[]> = {
  easy: [3, 3, 4, 4, 5],
  hard: [4, 5, 5, 6, 7],
  medium: [3, 4, 4, 5, 6],
};

/** Time for a puzzle is this much of the basic time, which grows with the number of pieces. */
const TIME_FACTOR: Record<Difficulty, number> = { easy: 1.5, hard: 0.7, medium: 1 };

export function boardSizeFor(pieceCount: number): number {
  return pieceCount <= 4 ? 6 : 7;
}

/** The board cells that a piece covers at a placement. */
export function coveredCells(piece: Piece, placement: Placement): Cell[] {
  return turnCells(piece.cells, placement.quarterTurns).map((cell) => ({
    column: cell.column + placement.origin.column,
    row: cell.row + placement.origin.row,
  }));
}

export function createGame(difficulty: Difficulty, seed: number): ShifterState {
  return startPuzzle(
    {
      difficulty,
      hintsUsed: 0,
      phase: 'playing',
      placements: {},
      puzzle: { boardSize: 0, pieces: [], solution: {}, target: [] },
      puzzleNumber: 0,
      score: 0,
      secondsLeft: 0,
      seed,
      selectedId: null,
      solvedCount: 0,
    },
    1
  );
}

/** Works out whether the pieces on the board form the target. */
export function evaluate(state: ShifterState): Evaluation {
  const counts = new Map<string, number>();

  for (const piece of state.puzzle.pieces) {
    const placement = state.placements[piece.id];
    if (!placement) continue;

    for (const cell of coveredCells(piece, placement)) {
      counts.set(keyOf(cell), (counts.get(keyOf(cell)) ?? 0) + 1);
    }
  }

  const overlapping = [...counts].filter(([, count]) => count > 1).map(([key]) => cellFromKey(key));
  const uncovered = state.puzzle.target.filter((cell) => !counts.has(keyOf(cell)));
  const targetKeys = new Set(state.puzzle.target.map(keyOf));
  const spills = [...counts.keys()].some((key) => !targetKeys.has(key));
  const allPlaced = state.puzzle.pieces.every((piece) => state.placements[piece.id]);

  return {
    isSolved: allPlaced && overlapping.length === 0 && uncovered.length === 0 && !spills,
    overlapping,
    uncovered,
  };
}

/** Builds a puzzle that is known to be solvable: the target is made by putting the pieces together. */
export function generatePuzzle(
  pieceCount: number,
  seed: number
): { nextSeed: number; puzzle: Puzzle } {
  const boardSize = boardSizeFor(pieceCount);
  let currentSeed = seed;

  for (let attempt = 0; attempt < GENERATION_ATTEMPTS; attempt++) {
    const built = tryBuildPuzzle(pieceCount, boardSize, currentSeed);
    currentSeed = built.nextSeed;
    if (built.puzzle) return { nextSeed: currentSeed, puzzle: built.puzzle };
  }

  throw new Error('Could not generate a puzzle');
}

export function isInsideBoard(cells: readonly Cell[], boardSize: number): boolean {
  return cells.every(
    (cell) => cell.column >= 0 && cell.row >= 0 && cell.column < boardSize && cell.row < boardSize
  );
}

export function isWon(state: ShifterState): boolean {
  return state.solvedCount >= PUZZLES_TO_WIN;
}

/** Moves the selected piece by whole cells. A piece in the tray is put on the board first. */
export function moveSelected(
  state: ShifterState,
  columnStep: number,
  rowStep: number
): ShifterState {
  const piece = selectedPiece(state);
  if (state.phase !== 'playing' || !piece) return state;
  const current = state.placements[piece.id] ?? { origin: { column: 0, row: 0 }, quarterTurns: 0 };

  const origin = state.placements[piece.id]
    ? { column: current.origin.column + columnStep, row: current.origin.row + rowStep }
    : current.origin;

  return withPlacement(state, piece, { origin, quarterTurns: current.quarterTurns });
}

/** Moves on to the next puzzle, or ends the game after the last. */
export function nextPuzzle(state: ShifterState): ShifterState {
  if (state.phase !== 'solved' && state.phase !== 'timeUp') return state;
  if (state.puzzleNumber >= PUZZLES_PER_GAME) return { ...state, phase: 'finished' };

  return startPuzzle(state, state.puzzleNumber + 1);
}

/** Moves one piece that is not in its place to the place it has in the solution, for a penalty. */
export function placeHint(state: ShifterState): ShifterState {
  if (state.phase !== 'playing') return state;

  const piece = state.puzzle.pieces.find((candidate) => {
    const solution = state.puzzle.solution[candidate.id];
    const placement = state.placements[candidate.id];

    return solution && !(placement && samePlacement(placement, solution));
  });

  const solution = piece ? state.puzzle.solution[piece.id] : undefined;
  if (!piece || !solution) return state;

  return finishIfSolved({
    ...state,
    hintsUsed: state.hintsUsed + 1,
    placements: { ...state.placements, [piece.id]: solution },
    selectedId: piece.id,
  });
}

/** Puts the selected piece with its top-left corner on a cell, keeping the piece inside the board. */
export function placeSelected(state: ShifterState, cell: Cell): ShifterState {
  const piece = selectedPiece(state);
  if (state.phase !== 'playing' || !piece) return state;
  const quarterTurns = state.placements[piece.id]?.quarterTurns ?? 0;

  return withPlacement(state, piece, { origin: cell, quarterTurns });
}

/** The points a puzzle earns when it is solved with this many seconds left. */
export function pointsForSolve(secondsLeft: number, hintsUsed: number): number {
  return Math.max(
    0,
    BASE_POINTS +
      Math.max(0, Math.floor(secondsLeft)) * POINTS_PER_SECOND_LEFT -
      hintsUsed * HINT_PENALTY
  );
}

/** Takes the selected piece off the board and back into the tray. */
export function returnSelected(state: ShifterState): ShifterState {
  if (state.phase !== 'playing' || state.selectedId === null) return state;

  const rest = Object.fromEntries(
    Object.entries(state.placements).filter(([id]) => Number(id) !== state.selectedId)
  );

  return { ...state, placements: rest };
}

/** Turns the selected piece a quarter turn clockwise. A piece in the tray is put on the board first. */
export function rotateSelected(state: ShifterState): ShifterState {
  const piece = selectedPiece(state);
  if (state.phase !== 'playing' || !piece) return state;
  const current = state.placements[piece.id] ?? { origin: { column: 0, row: 0 }, quarterTurns: 0 };

  return withPlacement(state, piece, {
    origin: current.origin,
    quarterTurns: current.quarterTurns + 1,
  });
}

export function secondsForPuzzle(difficulty: Difficulty, pieceCount: number): number {
  return Math.round((30 + 15 * pieceCount) * TIME_FACTOR[difficulty]);
}

/** Picks a piece from the tray, or one already on the board, to move. */
export function selectPiece(state: ShifterState, id: number): ShifterState {
  if (state.phase !== 'playing' || !state.puzzle.pieces.some((piece) => piece.id === id))
    return state;

  return { ...state, selectedId: state.selectedId === id ? null : id };
}

/** One second passes. When the clock reaches zero the puzzle is over. */
export function tick(state: ShifterState): ShifterState {
  if (state.phase !== 'playing') return state;
  const secondsLeft = state.secondsLeft - 1;

  return secondsLeft <= 0 ? timeUp({ ...state, secondsLeft: 0 }) : { ...state, secondsLeft };
}

/** The time ran out before the puzzle was solved. */
export function timeUp(state: ShifterState): ShifterState {
  return state.phase === 'playing' ? { ...state, phase: 'timeUp', selectedId: null } : state;
}

/** Turns cells clockwise by quarter turns and moves them so that the top-left corner of their bounds is 0, 0. */
export function turnCells(cells: readonly Cell[], quarterTurns: number): Cell[] {
  const turns = ((quarterTurns % 4) + 4) % 4;
  let turned = cells.map((cell) => ({ ...cell }));

  for (let turn = 0; turn < turns; turn++) {
    turned = turned.map((cell) => ({ column: -cell.row, row: cell.column }));
  }

  const lowestColumn = Math.min(...turned.map((cell) => cell.column));
  const lowestRow = Math.min(...turned.map((cell) => cell.row));

  return turned.map((cell) => ({ column: cell.column - lowestColumn, row: cell.row - lowestRow }));
}

function finishIfSolved(state: ShifterState): ShifterState {
  if (!evaluate(state).isSolved) return state;

  return {
    ...state,
    phase: 'solved',
    score: state.score + pointsForSolve(state.secondsLeft, state.hintsUsed),
    selectedId: null,
    solvedCount: state.solvedCount + 1,
  };
}

function samePlacement(first: Placement, second: Placement): boolean {
  return (
    first.quarterTurns === second.quarterTurns &&
    first.origin.column === second.origin.column &&
    first.origin.row === second.origin.row
  );
}

function selectedPiece(state: ShifterState): Piece | undefined {
  return state.puzzle.pieces.find((piece) => piece.id === state.selectedId);
}

function startPuzzle(state: ShifterState, puzzleNumber: number): ShifterState {
  const pieceCount = PIECE_COUNTS[state.difficulty][puzzleNumber - 1] ?? 3;
  const { nextSeed, puzzle } = generatePuzzle(pieceCount, state.seed);

  return {
    ...state,
    hintsUsed: 0,
    phase: 'playing',
    placements: {},
    puzzle,
    puzzleNumber,
    secondsLeft: secondsForPuzzle(state.difficulty, pieceCount),
    seed: nextSeed,
    selectedId: null,
  };
}

/** Stores a placement, shifted back inside the board if it would stick out. */
function withPlacement(state: ShifterState, piece: Piece, placement: Placement): ShifterState {
  const quarterTurns = ((placement.quarterTurns % 4) + 4) % 4;
  const size = state.puzzle.boardSize;
  const shape = turnCells(piece.cells, quarterTurns);
  const width = Math.max(...shape.map((cell) => cell.column)) + 1;
  const height = Math.max(...shape.map((cell) => cell.row)) + 1;

  const origin = {
    column: Math.min(Math.max(placement.origin.column, 0), size - width),
    row: Math.min(Math.max(placement.origin.row, 0), size - height),
  };

  return finishIfSolved({
    ...state,
    placements: { ...state.placements, [piece.id]: { origin, quarterTurns } },
  });
}

const keyOf = (cell: Cell): string => `${cell.column},${cell.row}`;

function cellFromKey(key: string): Cell {
  const [column, row] = key.split(',').map(Number);

  return { column: column ?? 0, row: row ?? 0 };
}

function cellsOf(...pairs: [number, number][]): Cell[] {
  return pairs.map(([column, row]) => ({ column, row }));
}

function touchesOccupied(cell: Cell, occupied: ReadonlySet<string>): boolean {
  return [
    { column: cell.column + 1, row: cell.row },
    { column: cell.column - 1, row: cell.row },
    { column: cell.column, row: cell.row + 1 },
    { column: cell.column, row: cell.row - 1 },
  ].some((neighbour) => occupied.has(keyOf(neighbour)));
}

function tryBuildPuzzle(
  pieceCount: number,
  boardSize: number,
  startSeed: number
): { nextSeed: number; puzzle: null | Puzzle } {
  let seed = startSeed;
  const occupied = new Set<string>();
  const pieces: Piece[] = [];
  const solution: Record<number, Placement> = {};

  for (let id = 1; id <= pieceCount; id++) {
    const shapeDraw = drawIntegerFromSeed(seed, 0, SHAPE_NAMES.length);
    seed = shapeDraw.nextSeed;
    const shape = SHAPE_NAMES[shapeDraw.value] ?? 'domino';
    const piece: Piece = { cells: SHAPES[shape], id, shape };

    const options: Placement[] = [];

    for (let quarterTurns = 0; quarterTurns < 4; quarterTurns++) {
      for (let row = 0; row < boardSize; row++) {
        for (let column = 0; column < boardSize; column++) {
          const placement = { origin: { column, row }, quarterTurns };
          const cells = coveredCells(piece, placement);
          if (!isInsideBoard(cells, boardSize)) continue;
          if (cells.some((cell) => occupied.has(keyOf(cell)))) continue;
          if (id > 1 && !cells.some((cell) => touchesOccupied(cell, occupied))) continue;
          options.push(placement);
        }
      }
    }

    if (options.length === 0) return { nextSeed: seed, puzzle: null };

    const choice = drawIntegerFromSeed(seed, 0, options.length);
    seed = choice.nextSeed;
    const placement = options[choice.value] as Placement;
    for (const cell of coveredCells(piece, placement)) occupied.add(keyOf(cell));
    pieces.push(piece);
    solution[id] = placement;
  }

  const target = [...occupied]
    .map(cellFromKey)
    .sort((first, second) => first.row - second.row || first.column - second.column);

  return { nextSeed: seed, puzzle: { boardSize, pieces, solution, target } };
}
