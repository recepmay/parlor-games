import { describe, expect, it } from 'vitest';

import { randomFromSeed } from '@/libraries/utilities/game/seeded-random';

import {
  BOARD_CELLS,
  type BoardSize,
  type Cell,
  chooseMove,
  createGame,
  evaluate,
  indexOfCell,
  isLegalMove,
  legalMoves,
  move,
  type TrapState,
} from './one-move-ahead.logic';

const cellAt = (column: number, row: number): Cell => ({ column, row });
const noRandom = () => 0;

/** A game in which the given cells are blocked, with the tokens where they are said to be. */
function positionWith(
  blockedCells: Cell[],
  first: Cell,
  second: Cell,
  size: BoardSize = 'small'
): TrapState {
  const game = createGame(size);
  const blocked = Array<boolean>(game.size * game.size).fill(false);
  for (const cell of [...blockedCells, first, second]) blocked[indexOfCell(game.size, cell)] = true;

  return { ...game, blocked, positions: { 1: first, 2: second } };
}

describe('a new game', () => {
  it('has the tokens in opposite corners, on cells that are already used', () => {
    for (const size of ['small', 'medium', 'large'] as const) {
      const game = createGame(size);
      const cells = BOARD_CELLS[size];

      expect(game.size).toBe(cells);
      expect(game.positions[1]).toEqual(cellAt(0, 0));
      expect(game.positions[2]).toEqual(cellAt(cells - 1, cells - 1));
      expect(game.blocked.filter(Boolean)).toHaveLength(2);
      expect(game.current).toBe(1);
    }
  });

  it('offers three board sizes that get bigger', () => {
    expect(BOARD_CELLS.small).toBeLessThan(BOARD_CELLS.medium);
    expect(BOARD_CELLS.medium).toBeLessThan(BOARD_CELLS.large);
  });
});

describe('legal moves', () => {
  it('lets a token in a corner move to three cells', () => {
    expect(legalMoves(createGame('small'), 1)).toHaveLength(3);
  });

  it('lets a token in the middle move to eight cells', () => {
    const game = positionWith([], cellAt(2, 2), cellAt(4, 4));

    expect(legalMoves(game, 1)).toHaveLength(8);
  });

  it('leaves out used cells, and the other token', () => {
    const game = positionWith([cellAt(1, 1)], cellAt(0, 0), cellAt(1, 0));
    const moves = legalMoves(game, 1);

    expect(moves).toEqual([cellAt(0, 1)]);
  });

  it('never goes off the board', () => {
    const game = createGame('small');

    for (const cell of legalMoves(game, 1)) {
      expect(cell.column).toBeGreaterThanOrEqual(0);
      expect(cell.row).toBeLessThan(game.size);
    }
  });
});

describe('moving', () => {
  it('moves the token, blocks the new cell and passes the turn', () => {
    const game = move(createGame('small'), cellAt(1, 1));

    expect(game.positions[1]).toEqual(cellAt(1, 1));
    expect(game.blocked[indexOfCell(5, cellAt(1, 1))]).toBe(true);
    expect(game.current).toBe(2);
    expect(game.moves).toBe(1);
  });

  it('keeps the cell that was left blocked', () => {
    let game = move(createGame('small'), cellAt(1, 1));
    game = move(game, cellAt(3, 3));

    expect(isLegalMove(move(game, cellAt(2, 2)), cellAt(0, 0))).toBe(false);
    expect(game.blocked[indexOfCell(5, cellAt(0, 0))]).toBe(true);
  });

  it('refuses a move that is too far, onto a used cell, or onto the other token', () => {
    const game = createGame('small');

    expect(move(game, cellAt(2, 2))).toBe(game);
    expect(move(game, cellAt(0, 0))).toBe(game);
    expect(move(game, cellAt(4, 4))).toBe(game);
  });

  it('refuses any move once the game is finished', () => {
    const finished: TrapState = { ...createGame('small'), status: 'finished', winner: 1 };

    expect(move(finished, cellAt(1, 1))).toBe(finished);
  });
});

describe('trapping', () => {
  it('is won by the player whose move leaves the other with nowhere to go', () => {
    // Player 2 is in the corner (4,4) with only (3,4) open. Player 1 moves onto it.
    const game = positionWith([cellAt(3, 3), cellAt(4, 3)], cellAt(2, 4), cellAt(4, 4));
    const next = move(game, cellAt(3, 4));

    expect(next.status).toBe('finished');
    expect(next.winner).toBe(1);
  });

  it('does not end the game while the other player can still move', () => {
    const next = move(createGame('small'), cellAt(1, 1));

    expect(next.status).toBe('playing');
    expect(next.winner).toBeNull();
  });

  it('lets a player be trapped by their own earlier moves', () => {
    const game = positionWith(
      [cellAt(3, 3), cellAt(4, 3), cellAt(3, 4)],
      cellAt(0, 0),
      cellAt(4, 4)
    );

    const next = move(game, cellAt(1, 0));

    expect(next.winner).toBe(1);
  });
});

describe('the computer player', () => {
  it('only plays legal moves', () => {
    for (const difficulty of ['easy', 'medium', 'hard'] as const) {
      let game = createGame('medium');

      for (let turn = 0; turn < 12 && game.status === 'playing'; turn++) {
        const choice = chooseMove(game, difficulty, Math.random);
        expect(choice).not.toBeNull();
        expect(isLegalMove(game, choice as Cell)).toBe(true);
        game = move(game, choice as Cell);
      }
    }
  });

  it('takes a move that traps the opponent when there is one', () => {
    const game = positionWith([cellAt(3, 3), cellAt(4, 3)], cellAt(2, 4), cellAt(4, 4));

    expect(chooseMove(game, 'medium', noRandom)).toEqual(cellAt(3, 4));
    expect(chooseMove(game, 'hard', noRandom)).toEqual(cellAt(3, 4));
  });

  it('plays a legal move in a cramped position', () => {
    const game = positionWith(
      [cellAt(1, 1), cellAt(2, 0), cellAt(2, 1), cellAt(0, 2), cellAt(1, 2)],
      cellAt(0, 0),
      cellAt(3, 3),
      'small'
    );

    const choice = chooseMove(game, 'hard', noRandom);

    expect(choice).not.toBeNull();
    expect(isLegalMove(game, choice as Cell)).toBe(true);
  });

  it('returns nothing when it has no move', () => {
    const game = positionWith(
      [cellAt(1, 0), cellAt(0, 1), cellAt(1, 1)],
      cellAt(0, 0),
      cellAt(4, 4)
    );

    expect(chooseMove(game, 'hard', noRandom)).toBeNull();
  });

  it('beats the random player most of the time on the hardest level', () => {
    // Always the same six games: with real chance this failed once in a while without a reason.
    const random = randomFromSeed(1);
    let wins = 0;

    for (let gameNumber = 0; gameNumber < 6; gameNumber++) {
      let game = createGame('small');

      while (game.status === 'playing') {
        const computerTurn = game.current === 2;

        const choice = computerTurn
          ? chooseMove(game, 'hard', random)
          : (legalMoves(game, 1)[Math.floor(random() * legalMoves(game, 1).length)] as Cell);

        game = move(game, choice as Cell);
      }

      if (game.winner === 2) wins += 1;
    }

    expect(wins).toBeGreaterThanOrEqual(5);
  });

  it('values being trapped as the worst and trapping as the best', () => {
    const won: TrapState = { ...createGame('small'), status: 'finished', winner: 1 };

    expect(evaluate(won, 1)).toBeGreaterThan(evaluate(createGame('small'), 1));
    expect(evaluate(won, 2)).toBeLessThan(evaluate(createGame('small'), 2));
  });
});
