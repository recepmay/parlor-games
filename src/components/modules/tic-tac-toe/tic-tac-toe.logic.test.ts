import { describe, expect, it } from 'vitest';

import {
  bestMoves,
  type Board,
  type Cell,
  emptyBoard,
  getWinner,
  isFull,
  legalMoves,
} from './tic-tac-toe.logic';

const boardFromRows = (rows: string): Board =>
  rows
    .replace(/\s/g, '')
    .split('')
    .map((character): Cell => (character === 'X' || character === 'O' ? character : null));

describe('tic-tac-toe rules', () => {
  it('detects all eight winning lines', () => {
    const wins = [
      'XXX......',
      '...XXX...',
      '......XXX',
      'X..X..X..',
      '.X..X..X.',
      '..X..X..X',
      'X...X...X',
      '..X.X.X..',
    ];
    for (const word of wins) expect(getWinner(boardFromRows(word))?.mark).toBe('X');
  });

  it('does not report a winner on a draw or an empty board', () => {
    expect(getWinner(emptyBoard())).toBeNull();
    const draw = boardFromRows('XOX XOO OXX');
    expect(getWinner(draw)).toBeNull();
    expect(isFull(draw)).toBe(true);
  });

  it('lists legal moves', () => {
    expect(legalMoves(boardFromRows('XO. ... ..X'))).toEqual([2, 3, 4, 5, 6, 7]);
  });

  it('takes an immediate win', () => {
    expect(bestMoves(boardFromRows('OO. XX. X..'), 'O')).toEqual([2]);
  });

  it('blocks an immediate loss', () => {
    expect(bestMoves(boardFromRows('XX. O.. ...'), 'O')).toEqual([2]);
  });

  it('never loses from the empty board when playing perfectly against itself', () => {
    let board = emptyBoard();
    let turn: 'O' | 'X' = 'X';
    while (!getWinner(board) && !isFull(board)) {
      const [move] = bestMoves(board, turn);
      board = board.map((cell, index) => (index === move ? turn : cell));
      turn = turn === 'X' ? 'O' : 'X';
    }
    expect(getWinner(board)).toBeNull();
  });
});
