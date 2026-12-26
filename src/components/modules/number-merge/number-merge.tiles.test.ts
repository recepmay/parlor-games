import { describe, expect, it } from 'vitest';

import { type Board, type Direction, move } from './number-merge.logic';
import { slideTiles, tilesFromBoard } from './number-merge.tiles';

const DIRECTIONS: readonly Direction[] = ['up', 'down', 'left', 'right'];

function boardOf(tiles: ReturnType<typeof slideTiles>): Board {
  const board: Board = Array.from({ length: 4 }, () => Array<number>(4).fill(0));

  for (const tile of tiles) {
    if (!tile.isLeaving) (board[tile.row] as number[])[tile.column] = tile.value;
  }

  return board;
}

const SAMPLE_BOARDS: readonly Board[] = [
  [
    [2, 2, 2, 2],
    [0, 0, 0, 0],
    [4, 0, 4, 8],
    [2, 4, 0, 2],
  ],
  [
    [0, 2, 0, 2],
    [2, 0, 0, 2],
    [8, 8, 16, 16],
    [0, 0, 0, 4],
  ],
  [
    [2, 4, 8, 16],
    [16, 8, 4, 2],
    [2, 4, 8, 16],
    [16, 8, 4, 2],
  ],
];

describe('slideTiles', () => {
  it('lands every tile where the board rules put it', () => {
    for (const board of SAMPLE_BOARDS) {
      for (const direction of DIRECTIONS) {
        const slid = slideTiles(tilesFromBoard(board, 1).tiles, direction);

        expect(boardOf(slid)).toEqual(move(board, direction).board);
      }
    }
  });

  it('keeps the identity of tiles that only slide', () => {
    const board: Board = [
      [0, 0, 0, 2],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ];

    const { tiles } = tilesFromBoard(board, 7);
    const [slid] = slideTiles(tiles, 'left');

    expect(slid).toMatchObject({ column: 0, id: 7, row: 0, value: 2 });
  });

  it('marks the absorbed tile as leaving and the surviving one as merged', () => {
    const board: Board = [
      [2, 2, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ];

    const slid = slideTiles(tilesFromBoard(board, 1).tiles, 'left');

    expect(slid.filter((tile) => tile.isLeaving)).toHaveLength(1);
    expect(slid.find((tile) => !tile.isLeaving)).toMatchObject({ isMerged: true, value: 4 });
  });
});
