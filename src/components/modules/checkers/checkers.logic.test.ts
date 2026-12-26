import { describe, expect, it } from 'vitest';

import {
  type CheckersState,
  chooseCpuMove,
  countPieces,
  legalMoves,
  newGame,
  playMove,
  QUIET_MOVE_LIMIT,
  type Square,
  squareIndex,
} from './checkers.logic';

const KINDS: Record<string, Square> = {
  '.': null,
  O: { kind: 'king', owner: 2 },
  o: { kind: 'man', owner: 2 },
  X: { kind: 'king', owner: 1 },
  x: { kind: 'man', owner: 1 },
};

/** Builds a position from eight rows of eight characters: x/X are player 1's men/kings, o/O player 2's. */
function position(rows: string[], turn: 1 | 2 = 1, quietMoves = 0): CheckersState {
  const board = rows
    .join('')
    .split('')
    .map((character) => KINDS[character] ?? null);

  return { ...newGame(), board, quietMoves, turn };
}

const squareAt = (row: number, column: number) => squareIndex(row, column);

function play(state: CheckersState, from: number, to: number): CheckersState {
  const result = playMove(state, from, to);
  if (!result.ok) throw new Error(result.reason);

  return result.state;
}

describe('the starting position', () => {
  it('has twelve men a side on the dark squares', () => {
    const state = newGame();

    expect(countPieces(state, 1)).toBe(12);
    expect(countPieces(state, 2)).toBe(12);
    expect(state.turn).toBe(1);
    expect(state.board[squareAt(5, 0)]).toEqual({ kind: 'man', owner: 1 });
    expect(state.board[squareAt(2, 1)]).toEqual({ kind: 'man', owner: 2 });
    expect(
      state.board.every(
        (piece, square) => piece === null || (Math.floor(square / 8) + (square % 8)) % 2 === 1
      )
    ).toBe(true);
  });

  it('offers player 1 exactly the seven opening steps', () => {
    expect(legalMoves(newGame())).toHaveLength(7);
  });
});

describe('simple moves', () => {
  it('moves a man one square diagonally forward and passes the turn', () => {
    const state = play(newGame(), squareAt(5, 0), squareAt(4, 1));

    expect(state.board[squareAt(4, 1)]).toEqual({ kind: 'man', owner: 1 });
    expect(state.board[squareAt(5, 0)]).toBeNull();
    expect(state.turn).toBe(2);
  });

  it('refuses a man moving backwards, sideways, two squares, or onto a piece', () => {
    const state = position([
      '........',
      '........',
      '........',
      '...x....',
      '........',
      '.x.x....',
      '........',
      '........',
    ]);

    expect(playMove(state, squareAt(5, 1), squareAt(6, 2))).toEqual({
      ok: false,
      reason: 'illegalMove',
    });
    expect(playMove(state, squareAt(5, 1), squareAt(5, 2))).toEqual({
      ok: false,
      reason: 'illegalMove',
    });
    expect(playMove(state, squareAt(5, 1), squareAt(3, 1))).toEqual({
      ok: false,
      reason: 'illegalMove',
    });
    expect(playMove(state, squareAt(5, 3), squareAt(4, 3))).toEqual({
      ok: false,
      reason: 'illegalMove',
    });
  });

  it("refuses to move an empty square, an opponent's piece, or off the board", () => {
    const state = newGame();

    expect(playMove(state, squareAt(4, 1), squareAt(3, 2))).toEqual({
      ok: false,
      reason: 'noPiece',
    });
    expect(playMove(state, squareAt(2, 1), squareAt(3, 2))).toEqual({
      ok: false,
      reason: 'noPiece',
    });
    expect(playMove(state, squareAt(5, 0), -1)).toEqual({ ok: false, reason: 'illegalMove' });
  });

  it('never changes the state it was given', () => {
    const state = newGame();
    const before = [...state.board];
    play(state, squareAt(5, 0), squareAt(4, 1));

    expect(state.board).toEqual(before);
    expect(state.turn).toBe(1);
  });
});

describe('captures', () => {
  const jumpable = position([
    '........',
    '........',
    '........',
    '..o.....',
    '.x......',
    '........',
    '........',
    '.....x..',
  ]);

  it('jumps an adjacent opponent piece and removes it', () => {
    const state = play(jumpable, squareAt(4, 1), squareAt(2, 3));

    expect(state.board[squareAt(3, 2)]).toBeNull();
    expect(countPieces(state, 2)).toBe(0);
    expect(state.status).toBe('won');
  });

  it('makes a capture compulsory when one is available', () => {
    const state = position([
      '........',
      '........',
      '.......o',
      '..o.....',
      '.x......',
      '........',
      '.....x..',
      '........',
    ]);

    expect(legalMoves(state).every((move) => move.captured !== null)).toBe(true);
    expect(playMove(state, squareAt(6, 5), squareAt(5, 4))).toEqual({
      ok: false,
      reason: 'mustCapture',
    });
  });

  it('lets a man capture only forwards', () => {
    const state = position([
      '.o......',
      '........',
      '........',
      '........',
      '...x....',
      '..o.....',
      '........',
      '........',
    ]);

    expect(legalMoves(state).filter((move) => move.captured !== null)).toEqual([]);
  });

  it('continues a multiple jump with the same piece, and no other piece may move meanwhile', () => {
    const state = position([
      '........',
      '........',
      '..o.....',
      '........',
      '..o.....',
      '.x......',
      '.......x',
      '........',
    ]);

    const firstJump = play(state, squareAt(5, 1), squareAt(3, 3));

    expect(firstJump.turn).toBe(1);
    expect(firstJump.mustContinueFrom).toBe(squareAt(3, 3));
    expect(playMove(firstJump, squareAt(6, 7), squareAt(5, 6))).toEqual({
      ok: false,
      reason: 'mustContinue',
    });
    expect(legalMoves(firstJump)).toEqual([
      { captured: squareAt(2, 2), from: squareAt(3, 3), to: squareAt(1, 1) },
    ]);
  });

  it('finishes the multiple jump and then passes the turn', () => {
    const state = position([
      'o.......',
      '........',
      '..o.....',
      '........',
      '..o.....',
      '.x......',
      '.......x',
      '........',
    ]);

    const done = play(play(state, squareAt(5, 1), squareAt(3, 3)), squareAt(3, 3), squareAt(1, 1));

    expect(done.mustContinueFrom).toBeNull();
    expect(done.turn).toBe(2);
    expect(countPieces(done, 2)).toBe(1);
  });
});

describe('kings', () => {
  it('crowns a man that reaches the far row', () => {
    const state = position([
      '........',
      '..x.....',
      '........',
      '........',
      '........',
      '........',
      '.....o..',
      '........',
    ]);

    const crowned = play(state, squareAt(1, 2), squareAt(0, 3));

    expect(crowned.board[squareAt(0, 3)]).toEqual({ kind: 'king', owner: 1 });
  });

  it("crowns player 2's men on the bottom row", () => {
    const state = position(
      [
        '....x...',
        '........',
        '........',
        '........',
        '........',
        '........',
        '.o......',
        '........',
      ],
      2
    );

    expect(play(state, squareAt(6, 1), squareAt(7, 0)).board[squareAt(7, 0)]).toEqual({
      kind: 'king',
      owner: 2,
    });
  });

  it('moves a king one step in any diagonal direction', () => {
    const state = position([
      'o.......',
      '........',
      '........',
      '........',
      '...X....',
      '........',
      '........',
      '.......x',
    ]);

    expect(legalMoves(state).filter((move) => move.from === squareAt(4, 3))).toHaveLength(4);
  });

  it('lets a king capture backwards', () => {
    const state = position([
      'o.......',
      '........',
      '........',
      '........',
      '...X....',
      '....o...',
      '........',
      '.......x',
    ]);

    const move = legalMoves(state).find((candidate) => candidate.captured !== null);
    expect(move).toEqual({ captured: squareAt(5, 4), from: squareAt(4, 3), to: squareAt(6, 5) });
  });

  it('ends the turn when a man is crowned in the middle of a capture, even if the new king could jump on', () => {
    const state = position([
      '........',
      '..o.o...',
      '.x......',
      '........',
      '........',
      '........',
      '........',
      '.......x',
    ]);

    const after = play(state, squareAt(2, 1), squareAt(0, 3));

    expect(after.board[squareAt(0, 3)]).toEqual({ kind: 'king', owner: 1 });
    expect(after.mustContinueFrom).toBeNull();
    expect(after.turn).toBe(2);
  });
});

describe('the end of the game', () => {
  it('is won by capturing the last piece', () => {
    const state = position([
      '........',
      '........',
      '........',
      '..o.....',
      '.x......',
      '........',
      '........',
      '........',
    ]);

    const done = play(state, squareAt(4, 1), squareAt(2, 3));

    expect(done.status).toBe('won');
    expect(done.winner).toBe(1);
    expect(done.endReason).toBe('noPieces');
    expect(playMove(done, squareAt(2, 3), squareAt(1, 4))).toEqual({
      ok: false,
      reason: 'finished',
    });
  });

  it('is won when the opponent has pieces but cannot move', () => {
    const state = position([
      '.......o',
      '......x.',
      '.....x..',
      '........',
      '........',
      '........',
      '.x......',
      '........',
    ]);

    const done = play(state, squareAt(6, 1), squareAt(5, 0));

    expect(done.status).toBe('won');
    expect(done.winner).toBe(1);
    expect(done.endReason).toBe('blocked');
  });

  it('is a draw after the quiet-move limit with only kings moving', () => {
    const state = position(
      [
        '.......O',
        '........',
        '........',
        '........',
        '........',
        '........',
        '........',
        'X.......',
      ],
      1,
      QUIET_MOVE_LIMIT - 1
    );

    const done = play(state, squareAt(7, 0), squareAt(6, 1));

    expect(done.status).toBe('draw');
    expect(done.endReason).toBe('quietLimit');
    expect(done.winner).toBeNull();
  });

  it('counts a capture or a man move as progress', () => {
    const state = position(
      [
        '.......O',
        '........',
        '........',
        '........',
        '........',
        '........',
        '.x......',
        '..X.....',
      ],
      1,
      10
    );

    expect(play(state, squareAt(6, 1), squareAt(5, 0)).quietMoves).toBe(0);
    expect(play(state, squareAt(7, 2), squareAt(6, 3)).quietMoves).toBe(11);
  });
});

describe('chooseCpuMove', () => {
  it('always plays a legal move and finishes the game', () => {
    let state = newGame();

    for (let step = 0; step < 400 && state.status === 'playing'; step += 1) {
      const move = chooseCpuMove(state, 'easy');
      const played = move && playMove(state, move.from, move.to);
      if (!played?.ok) throw new Error('illegal move');
      state = played.state;
    }

    expect(state.status).not.toBe('playing');
  });
});
