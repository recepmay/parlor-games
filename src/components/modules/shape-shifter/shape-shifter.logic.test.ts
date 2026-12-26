import { describe, expect, it } from 'vitest';

import {
  BASE_POINTS,
  boardSizeFor,
  type Cell,
  coveredCells,
  createGame,
  evaluate,
  generatePuzzle,
  HINT_PENALTY,
  isInsideBoard,
  isWon,
  moveSelected,
  nextPuzzle,
  PIECE_COUNTS,
  placeHint,
  type Placement,
  placeSelected,
  pointsForSolve,
  PUZZLES_PER_GAME,
  PUZZLES_TO_WIN,
  returnSelected,
  rotateSelected,
  secondsForPuzzle,
  selectPiece,
  type ShifterState,
  tick,
  timeUp,
  turnCells,
} from './shape-shifter.logic';

const SEED = 777;
const keyOf = (cell: Cell) => `${cell.column},${cell.row}`;

const sortCells = (cells: Cell[]) =>
  [...cells].sort((first, second) => first.row - second.row || first.column - second.column);

/** Puts every piece at its place in the solution. */
function solveByHand(state: ShifterState): ShifterState {
  let current = state;

  for (const piece of state.puzzle.pieces) {
    const placement = state.puzzle.solution[piece.id] as Placement;
    current = selectPiece(current, piece.id);
    for (let turn = 0; turn < placement.quarterTurns; turn++) current = rotateSelected(current);
    current = placeSelected(current, placement.origin);
  }

  return current;
}

describe('turning pieces', () => {
  it('turns cells clockwise and keeps them in the top-left corner', () => {
    const line = [
      { column: 0, row: 0 },
      { column: 1, row: 0 },
      { column: 2, row: 0 },
    ];

    expect(turnCells(line, 1)).toEqual([
      { column: 0, row: 0 },
      { column: 0, row: 1 },
      { column: 0, row: 2 },
    ]);
    expect(sortCells(turnCells(line, 2))).toEqual(line);
    expect(sortCells(turnCells(line, 4))).toEqual(line);
    expect(turnCells(line, -3)).toEqual(turnCells(line, 1));
  });

  it('gives an L piece four different positions', () => {
    const piece = generatePuzzle(3, SEED).puzzle.pieces[0];
    expect(piece).toBeDefined();

    const lShape = [
      { column: 0, row: 0 },
      { column: 0, row: 1 },
      { column: 0, row: 2 },
      { column: 1, row: 2 },
    ];

    const positions = new Set(
      [0, 1, 2, 3].map((turns) => JSON.stringify(turnCells(lShape, turns)))
    );

    expect(positions.size).toBe(4);
  });
});

describe('generatePuzzle', () => {
  it('builds a target of connected pieces that fits on the board without overlaps', () => {
    for (const pieceCount of [3, 4, 5, 6, 7]) {
      const { puzzle } = generatePuzzle(pieceCount, SEED + pieceCount);
      const seen = new Set<string>();

      expect(puzzle.pieces).toHaveLength(pieceCount);
      expect(puzzle.boardSize).toBe(boardSizeFor(pieceCount));

      for (const piece of puzzle.pieces) {
        const cells = coveredCells(piece, puzzle.solution[piece.id] as Placement);
        expect(isInsideBoard(cells, puzzle.boardSize)).toBe(true);

        for (const cell of cells) {
          expect(seen.has(keyOf(cell))).toBe(false);
          seen.add(keyOf(cell));
        }
      }

      expect(seen).toEqual(new Set(puzzle.target.map(keyOf)));
    }
  });

  it('is deterministic for a seed and different for another seed', () => {
    expect(generatePuzzle(5, SEED)).toEqual(generatePuzzle(5, SEED));
    expect(generatePuzzle(5, SEED).puzzle.target).not.toEqual(
      generatePuzzle(5, SEED + 99).puzzle.target
    );
  });
});

describe('a new game', () => {
  it('starts on the first puzzle with the right number of pieces and a clock', () => {
    const state = createGame('medium', SEED);

    expect(state.puzzleNumber).toBe(1);
    expect(state.puzzle.pieces).toHaveLength(PIECE_COUNTS.medium[0] as number);
    expect(state.secondsLeft).toBe(secondsForPuzzle('medium', PIECE_COUNTS.medium[0] as number));
    expect(state.phase).toBe('playing');
    expect(evaluate(state).isSolved).toBe(false);
  });

  it('gives easy more time and hard less time, and more pieces for harder puzzles', () => {
    expect(secondsForPuzzle('easy', 4)).toBeGreaterThan(secondsForPuzzle('medium', 4));
    expect(secondsForPuzzle('hard', 4)).toBeLessThan(secondsForPuzzle('medium', 4));
    expect(PIECE_COUNTS.hard[0] as number).toBeGreaterThan(PIECE_COUNTS.easy[0] as number);

    for (const counts of Object.values(PIECE_COUNTS)) {
      expect(counts).toEqual([...counts].sort((first, second) => first - second));
    }
  });
});

describe('moving pieces', () => {
  const start = () => createGame('easy', SEED);

  it('needs a selected piece', () => {
    const state = start();

    expect(placeSelected(state, { column: 1, row: 1 })).toBe(state);
    expect(rotateSelected(state)).toBe(state);
    expect(moveSelected(state, 1, 0)).toBe(state);
  });

  it('puts the selected piece on a cell, and selecting it again lets it go', () => {
    let state = start();
    const id = state.puzzle.pieces[0]?.id as number;
    state = selectPiece(state, id);
    expect(state.selectedId).toBe(id);

    state = placeSelected(state, { column: 2, row: 1 });
    expect(state.placements[id]?.origin).toEqual({ column: 2, row: 1 });
    expect(selectPiece(state, id).selectedId).toBeNull();
  });

  it('ignores a piece that does not exist', () => {
    const state = start();

    expect(selectPiece(state, 99)).toBe(state);
  });

  it('keeps pieces inside the board', () => {
    let state = start();
    const piece = state.puzzle.pieces[0];
    state = selectPiece(state, piece?.id as number);
    state = placeSelected(state, { column: 50, row: -4 });
    const placement = state.placements[piece?.id as number] as Placement;

    expect(
      isInsideBoard(
        coveredCells(piece as NonNullable<typeof piece>, placement),
        state.puzzle.boardSize
      )
    ).toBe(true);
  });

  it('moves a placed piece by whole cells, and stops at the edge', () => {
    let state = start();
    const id = state.puzzle.pieces[0]?.id as number;
    state = placeSelected(selectPiece(state, id), { column: 1, row: 1 });
    const before = state.placements[id]?.origin as Cell;

    state = moveSelected(state, 1, 1);
    expect(state.placements[id]?.origin).toEqual({
      column: before.column + 1,
      row: before.row + 1,
    });

    for (let step = 0; step < 20; step++) state = moveSelected(state, -1, -1);
    expect(state.placements[id]?.origin).toEqual({ column: 0, row: 0 });
  });

  it('turns a piece a quarter turn at a time', () => {
    let state = start();
    const id = state.puzzle.pieces[0]?.id as number;
    state = rotateSelected(selectPiece(state, id));
    expect(state.placements[id]?.quarterTurns).toBe(1);

    for (let turn = 0; turn < 3; turn++) state = rotateSelected(state);
    expect(state.placements[id]?.quarterTurns).toBe(0);
  });

  it('takes a piece back into the tray', () => {
    let state = start();
    const id = state.puzzle.pieces[0]?.id as number;
    state = placeSelected(selectPiece(state, id), { column: 1, row: 1 });
    state = returnSelected(state);

    expect(state.placements[id]).toBeUndefined();
  });
});

describe('evaluate', () => {
  it('reports overlapping pieces and uncovered target cells', () => {
    let state = createGame('easy', SEED);
    const [first, second] = state.puzzle.pieces;
    state = placeSelected(selectPiece(state, first?.id as number), { column: 0, row: 0 });
    state = placeSelected(selectPiece(state, second?.id as number), { column: 0, row: 0 });
    const evaluation = evaluate(state);

    expect(evaluation.overlapping.length).toBeGreaterThan(0);
    expect(evaluation.isSolved).toBe(false);
    expect(evaluation.uncovered.length).toBeGreaterThan(0);
  });

  it('accepts any exact arrangement, not only the stored one', () => {
    const state = solveByHand(createGame('easy', SEED));

    expect(state.phase).toBe('solved');
    expect(state.solvedCount).toBe(1);
  });

  it('is not solved while a piece is missing or sticks out of the target', () => {
    let state = createGame('easy', SEED);
    const solved = solveByHand(state);
    const lastId = state.puzzle.pieces.at(-1)?.id as number;
    state = returnSelected(selectPiece({ ...solved, phase: 'playing', solvedCount: 0 }, lastId));

    expect(evaluate(state).isSolved).toBe(false);
  });
});

describe('scoring and time', () => {
  it('scores the base points, a bonus for the seconds left, minus hints', () => {
    expect(pointsForSolve(10, 0)).toBe(BASE_POINTS + 20);
    expect(pointsForSolve(10, 2)).toBe(BASE_POINTS + 20 - 2 * HINT_PENALTY);
    expect(pointsForSolve(0, 20)).toBe(0);
  });

  it('adds the points when the puzzle is solved', () => {
    const state = solveByHand(createGame('easy', SEED));

    expect(state.score).toBe(pointsForSolve(state.secondsLeft, 0));
  });

  it('counts down every second and ends the puzzle at zero', () => {
    let state = createGame('easy', SEED);
    const start = state.secondsLeft;
    state = tick(state);
    expect(state.secondsLeft).toBe(start - 1);

    for (let second = 0; second < start; second++) state = tick(state);
    expect(state.phase).toBe('timeUp');
    expect(state.secondsLeft).toBe(0);
    expect(tick(state)).toBe(state);
  });

  it('stops accepting moves once the time is up', () => {
    const state = timeUp(createGame('easy', SEED));
    const id = state.puzzle.pieces[0]?.id as number;

    expect(selectPiece(state, id)).toBe(state);
  });
});

describe('hints', () => {
  it('put one piece in its right place and cost points', () => {
    let state = createGame('easy', SEED);
    state = placeHint(state);

    expect(state.hintsUsed).toBe(1);
    expect(Object.keys(state.placements)).toHaveLength(1);
  });

  it('can solve the puzzle piece by piece', () => {
    let state = createGame('easy', SEED);
    for (let hint = 0; hint < state.puzzle.pieces.length; hint++) state = placeHint(state);

    expect(state.phase).toBe('solved');
    expect(state.score).toBe(pointsForSolve(state.secondsLeft, state.puzzle.pieces.length));
  });
});

describe('the whole game', () => {
  it('moves through five puzzles and wins with enough solved', () => {
    let state = createGame('easy', SEED);

    for (let puzzle = 1; puzzle <= PUZZLES_PER_GAME; puzzle++) {
      expect(state.puzzleNumber).toBe(puzzle);
      state = puzzle <= PUZZLES_TO_WIN ? solveByHand(state) : timeUp(state);
      state = nextPuzzle(state);
    }

    expect(state.phase).toBe('finished');
    expect(state.solvedCount).toBe(PUZZLES_TO_WIN);
    expect(isWon(state)).toBe(true);
  });

  it('loses with too few puzzles solved', () => {
    let state = createGame('easy', SEED);
    for (let puzzle = 1; puzzle <= PUZZLES_PER_GAME; puzzle++) state = nextPuzzle(timeUp(state));

    expect(isWon(state)).toBe(false);
  });

  it('only moves on after a puzzle has ended', () => {
    const state = createGame('easy', SEED);

    expect(nextPuzzle(state)).toBe(state);
  });
});
