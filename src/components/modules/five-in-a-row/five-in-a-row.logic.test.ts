import { describe, expect, it } from 'vitest';

import type { Player } from '@/libraries/utilities/game/two-player';

import {
  type Cell,
  chooseCpuPoint,
  countStones,
  findLine,
  type GameState,
  newGame,
  placeStone,
  SIZE,
} from './five-in-a-row.logic';

const pointAt = (row: number, column: number) => row * SIZE + column;

/** Moves for player 1 along a line, with player 2 playing harmlessly in a far row between them. */
function lineMoves(squares: number[]): number[] {
  const filler = [
    pointAt(12, 0),
    pointAt(12, 2),
    pointAt(12, 4),
    pointAt(12, 6),
    pointAt(12, 8),
    pointAt(12, 10),
  ];

  return squares.flatMap((square, position) =>
    position < squares.length - 1 ? [square, filler[position] as number] : [square]
  );
}

/** Plays a list of squares in turn, failing if one is refused. */
function playAll(squares: number[], from: GameState = newGame()): GameState {
  return squares.reduce((state, square) => {
    const result = placeStone(state, square);
    if (!result.ok) throw new Error(`move ${square} refused: ${result.reason}`);

    return result.state;
  }, from);
}

describe('a new game', () => {
  it('is empty with player 1 to move', () => {
    const state = newGame();

    expect(state.board).toHaveLength(SIZE * SIZE);
    expect(state.board.every((cell) => cell === 0)).toBe(true);
    expect(state.turn).toBe(1);
    expect(state.status).toBe('playing');
  });
});

describe('placing stones', () => {
  it('puts one stone of the right colour on the board and passes the turn', () => {
    const result = placeStone(newGame(), pointAt(6, 6));

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.state.board[pointAt(6, 6)]).toBe(1);
    expect(result.state.turn).toBe(2);
    expect(result.state.lastMove).toBe(pointAt(6, 6));
    expect(countStones(result.state, 1)).toBe(1);
    expect(countStones(result.state, 2)).toBe(0);
  });

  it('alternates between the players', () => {
    const state = playAll([pointAt(0, 0), pointAt(0, 1), pointAt(0, 2)]);

    expect(state.board[pointAt(0, 0)]).toBe(1);
    expect(state.board[pointAt(0, 1)]).toBe(2);
    expect(state.board[pointAt(0, 2)]).toBe(1);
    expect(state.turn).toBe(2);
  });

  it('never changes the state that was passed in', () => {
    const state = newGame();
    const snapshot = [...state.board];

    placeStone(state, 5);

    expect(state.board).toEqual(snapshot);
    expect(state.turn).toBe(1);
  });

  it('refuses an occupied point and a point outside the board, without losing the turn', () => {
    const state = playAll([pointAt(3, 3)]);

    expect(placeStone(state, pointAt(3, 3))).toEqual({ ok: false, reason: 'occupied' });
    expect(placeStone(state, -1)).toEqual({ ok: false, reason: 'outside' });
    expect(placeStone(state, SIZE * SIZE)).toEqual({ ok: false, reason: 'outside' });
    expect(placeStone(state, 2.5)).toEqual({ ok: false, reason: 'outside' });
    expect(state.turn).toBe(2);
  });
});

describe('winning', () => {
  it('detects five in a row', () => {
    const state = playAll(
      lineMoves([pointAt(5, 3), pointAt(5, 4), pointAt(5, 5), pointAt(5, 6), pointAt(5, 7)])
    );

    expect(state.status).toBe('won');
    expect(state.winner).toBe(1);
    expect(state.line).toEqual([
      pointAt(5, 3),
      pointAt(5, 4),
      pointAt(5, 5),
      pointAt(5, 6),
      pointAt(5, 7),
    ]);
  });

  it('detects five in a column', () => {
    const state = playAll(
      lineMoves([pointAt(2, 9), pointAt(3, 9), pointAt(4, 9), pointAt(5, 9), pointAt(6, 9)])
    );

    expect(state.winner).toBe(1);
    expect(state.line).toHaveLength(5);
  });

  it('detects both diagonals', () => {
    const down = playAll(
      lineMoves([pointAt(1, 1), pointAt(2, 2), pointAt(3, 3), pointAt(4, 4), pointAt(5, 5)])
    );

    const rising = playAll(
      lineMoves([pointAt(8, 2), pointAt(7, 3), pointAt(6, 4), pointAt(5, 5), pointAt(4, 6)])
    );

    expect(down.status).toBe('won');
    expect(rising.status).toBe('won');
  });

  it('lets player 2 win too', () => {
    const state = playAll([
      pointAt(0, 0),
      pointAt(5, 3),
      pointAt(0, 2),
      pointAt(5, 4),
      pointAt(0, 4),
      pointAt(5, 5),
      pointAt(0, 6),
      pointAt(5, 6),
      pointAt(0, 8),
      pointAt(5, 7),
    ]);

    expect(state.winner).toBe(2);
    expect(state.turn).toBe(2);
  });

  it('does not count four, or five that are broken by an opposing stone', () => {
    const four = playAll(lineMoves([pointAt(5, 3), pointAt(5, 4), pointAt(5, 5), pointAt(5, 6)]));
    expect(four.status).toBe('playing');

    const broken = playAll([
      pointAt(7, 3),
      pointAt(7, 5),
      pointAt(7, 4),
      pointAt(0, 0),
      pointAt(7, 6),
      pointAt(0, 2),
      pointAt(7, 7),
      pointAt(0, 4),
    ]);

    expect(broken.status).toBe('playing');
  });

  it('counts a line longer than five', () => {
    const board: Cell[] = Array<Cell>(SIZE * SIZE).fill(0);
    for (let column = 2; column < 9; column++) board[pointAt(4, column)] = 1;

    expect(findLine(board, pointAt(4, 5))).toHaveLength(7);
    expect(findLine(board, pointAt(0, 0))).toEqual([]);
  });

  it('does not wrap a line round the edge of the board', () => {
    const board: Cell[] = Array<Cell>(SIZE * SIZE).fill(0);
    for (const column of [SIZE - 2, SIZE - 1]) board[pointAt(3, column)] = 1;
    for (const column of [0, 1, 2]) board[pointAt(4, column)] = 1;

    expect(findLine(board, pointAt(3, SIZE - 1))).toEqual([]);
    expect(findLine(board, pointAt(4, 0))).toEqual([]);
  });

  it('accepts no more moves once the game is won', () => {
    const state = playAll(
      lineMoves([pointAt(5, 3), pointAt(5, 4), pointAt(5, 5), pointAt(5, 6), pointAt(5, 7)])
    );

    expect(placeStone(state, pointAt(0, 0))).toEqual({ ok: false, reason: 'finished' });
  });
});

describe('drawing', () => {
  /** Pairs of columns alternate colour from row to row, which never makes a line of five. */
  const colourAt = (index: number): Player =>
    (Math.floor(index / SIZE) + Math.floor((index % SIZE) / 2)) % 2 === 0 ? 1 : 2;

  const fullBoard = Array.from({ length: SIZE * SIZE }, (_, index) => colourAt(index));

  it('uses a pattern with no line of five in it', () => {
    expect(fullBoard.every((_, index) => findLine(fullBoard, index).length === 0)).toBe(true);
  });

  it('is a draw when the last point is filled and makes no line', () => {
    const lastPoint = SIZE * SIZE - 1;

    const almostFull: GameState = {
      ...newGame(),
      board: fullBoard.map((cell, index) => (index === lastPoint ? 0 : cell)),
      moveCount: SIZE * SIZE - 1,
      turn: colourAt(lastPoint),
    };

    const result = placeStone(almostFull, lastPoint);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.state.status).toBe('draw');
    expect(result.state.winner).toBeNull();
    expect(placeStone(result.state, 0)).toEqual({ ok: false, reason: 'finished' });
  });
});

describe('chooseCpuPoint', () => {
  /** Player 1 plays the first list, player 2 the second, in turn. */
  const boardAfter = (first: readonly number[], second: readonly number[]) =>
    first
      .flatMap((point, index) => [point, second[index]])
      .filter((point) => point !== undefined)
      .reduce((state, point) => {
        const placed = placeStone(state, point);
        if (!placed.ok) throw new Error(placed.reason);

        return placed.state;
      }, newGame());

  it('starts in the middle', () => {
    expect(chooseCpuPoint(newGame(), 'hard')).toBe(84);
  });

  it('completes its own five', () => {
    const state = boardAfter([0, 2, 4, 6, 8], [84, 85, 86, 87]);

    expect([83, 88]).toContain(chooseCpuPoint(state, 'hard'));
  });

  it('stops a four of the other player', () => {
    const state = boardAfter([84, 85, 86, 87], [83, 0, 2]);

    expect(chooseCpuPoint(state, 'hard')).toBe(88);
  });
});
