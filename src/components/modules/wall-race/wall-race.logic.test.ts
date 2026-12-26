import { describe, expect, it } from 'vitest';

import {
  applyMove,
  canPlaceWall,
  chooseCpuMove,
  GOAL_ROW,
  initialState,
  isStepBlocked,
  legalMoves,
  legalWalls,
  shortestPath,
  type Wall,
  type WallRaceState,
  winner,
} from './wall-race.logic';

function stateWith(partial: Partial<WallRaceState>): WallRaceState {
  return { ...initialState(), ...partial };
}

describe('wall race', () => {
  it('starts each pawn in the middle of its own edge, eight steps from the goal', () => {
    const state = initialState();

    expect(shortestPath(state.walls, state.pawns.you, GOAL_ROW.you)).toBe(8);
    expect(shortestPath(state.walls, state.pawns.cpu, GOAL_ROW.cpu)).toBe(8);
  });

  it('lets a pawn step in four directions in the open, and not off the board', () => {
    const state = initialState();

    expect(legalMoves(state, 'you')).toHaveLength(3);
  });

  it('blocks a step through a wall, on both cells the wall covers', () => {
    const wall: Wall = { column: 3, direction: 'horizontal', row: 4 };

    expect(isStepBlocked([wall], { column: 3, row: 4 }, { column: 3, row: 5 })).toBe(true);
    expect(isStepBlocked([wall], { column: 4, row: 4 }, { column: 4, row: 5 })).toBe(true);
    expect(isStepBlocked([wall], { column: 5, row: 4 }, { column: 5, row: 5 })).toBe(false);
  });

  it('jumps straight over an adjacent opponent', () => {
    const state = stateWith({
      pawns: { cpu: { column: 4, row: 3 }, you: { column: 4, row: 4 } },
    });

    expect(legalMoves(state, 'you')).toContainEqual({ column: 4, row: 2 });
    expect(legalMoves(state, 'you')).not.toContainEqual({ column: 4, row: 3 });
  });

  it('steps diagonally when a wall is behind the opponent', () => {
    const state = stateWith({
      pawns: { cpu: { column: 4, row: 3 }, you: { column: 4, row: 4 } },
      walls: [{ column: 4, direction: 'horizontal', row: 2 }],
    });

    const moves = legalMoves(state, 'you');

    expect(moves).toContainEqual({ column: 3, row: 3 });
    expect(moves).toContainEqual({ column: 5, row: 3 });
    expect(moves).not.toContainEqual({ column: 4, row: 2 });
  });

  it('refuses walls that cross, overlap or seal a pawn in completely', () => {
    const wall: Wall = { column: 3, direction: 'horizontal', row: 3 };
    const state = stateWith({ walls: [wall] });

    expect(canPlaceWall(state, { column: 3, direction: 'vertical', row: 3 })).toBe(false);
    expect(canPlaceWall(state, { column: 4, direction: 'horizontal', row: 3 })).toBe(false);
    expect(canPlaceWall(state, { column: 5, direction: 'horizontal', row: 3 })).toBe(true);

    // Fence the CPU pawn in at the top edge except for the last gap, then try to close it.
    const sealed = stateWith({
      pawns: { cpu: { column: 0, row: 0 }, you: { column: 4, row: 8 } },
      walls: [{ column: 0, direction: 'vertical', row: 0 }],
    });

    expect(canPlaceWall(sealed, { column: 0, direction: 'horizontal', row: 0 })).toBe(false);
  });

  it('counts walls and passes the turn', () => {
    const state = initialState();

    const afterWall = applyMove(state, {
      type: 'wall',
      wall: { column: 0, direction: 'horizontal', row: 0 },
    });

    expect(afterWall.wallsLeft.you).toBe(9);
    expect(afterWall.turn).toBe('cpu');
    expect(legalWalls({ ...afterWall, wallsLeft: { cpu: 0, you: 0 } }, 'cpu')).toHaveLength(0);
  });

  it('declares the first pawn on its goal row the winner', () => {
    expect(winner(initialState())).toBeNull();
    expect(
      winner(stateWith({ pawns: { cpu: { column: 0, row: 3 }, you: { column: 4, row: 0 } } }))
    ).toBe('you');
    expect(
      winner(stateWith({ pawns: { cpu: { column: 0, row: 8 }, you: { column: 4, row: 4 } } }))
    ).toBe('cpu');
  });

  it('plays only legal moves as the CPU, on every difficulty', () => {
    for (const level of ['easy', 'medium', 'hard'] as const) {
      const state = { ...initialState(), turn: 'cpu' as const };
      const move = chooseCpuMove(state, level);

      if (move.type === 'move') {
        expect(legalMoves(state, 'cpu')).toContainEqual(move.cell);
      } else {
        expect(canPlaceWall(state, move.wall)).toBe(true);
      }
    }
  });
});
