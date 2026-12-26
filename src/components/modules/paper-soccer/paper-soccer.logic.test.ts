import { describe, expect, it } from 'vitest';

import {
  BOTTOM_GOAL_ROW,
  chooseCpuKick,
  directionBetween,
  edgeKey,
  legalDestinations,
  moveBall,
  movesBy,
  newGame,
  type PaperSoccerState,
  type Point,
  pointExists,
  pointKey,
  TOP_GOAL_ROW,
} from './paper-soccer.logic';

const pointAt = (column: number, row: number): Point => ({ column, row });

/** The ball somewhere else on a pitch with only the boundary drawn. */
function ballAt(column: number, row: number, turn: 1 | 2 = 1): PaperSoccerState {
  return { ...newGame(), ball: pointAt(column, row), turn };
}

function kick(state: PaperSoccerState, destination: Point) {
  const result = moveBall(state, destination);
  if (!result.ok) throw new Error(result.reason);

  return result;
}

describe('the pitch', () => {
  it('has points on the pitch and in the goal mouths, and nowhere else', () => {
    expect(pointExists(pointAt(0, 0))).toBe(true);
    expect(pointExists(pointAt(8, 10))).toBe(true);
    expect(pointExists(pointAt(4, TOP_GOAL_ROW))).toBe(true);
    expect(pointExists(pointAt(3, BOTTOM_GOAL_ROW))).toBe(true);
    expect(pointExists(pointAt(2, TOP_GOAL_ROW))).toBe(false);
    expect(pointExists(pointAt(9, 5))).toBe(false);
    expect(pointExists(pointAt(-1, 5))).toBe(false);
    expect(pointExists(pointAt(4, 12))).toBe(false);
    expect(pointExists(pointAt(4.5, 5))).toBe(false);
  });

  it('starts with the ball in the middle and player 1 to kick', () => {
    const state = newGame();

    expect(state.ball).toEqual(pointAt(4, 5));
    expect(state.turn).toBe(1);
    expect(legalDestinations(state)).toHaveLength(8);
  });

  it('names lines the same whichever way round they are given', () => {
    expect(edgeKey(pointAt(1, 1), pointAt(2, 2))).toBe(edgeKey(pointAt(2, 2), pointAt(1, 1)));
    expect(pointKey(pointAt(3, -1))).toBe('3,-1');
  });
});

describe('moving the ball', () => {
  it('moves one step in any of eight directions and passes the turn', () => {
    const { bounced, state } = kick(newGame(), pointAt(5, 4));

    expect(state.ball).toEqual(pointAt(5, 4));
    expect(state.turn).toBe(2);
    expect(bounced).toBe(false);
    expect(state.history).toEqual([{ from: pointAt(4, 5), player: 1, to: pointAt(5, 4) }]);
  });

  it('refuses a move that is not to a neighbouring point, or that leaves the pitch', () => {
    const state = newGame();

    expect(moveBall(state, pointAt(6, 5))).toEqual({ ok: false, reason: 'notAdjacent' });
    expect(moveBall(state, pointAt(4, 5))).toEqual({ ok: false, reason: 'notAdjacent' });
    expect(moveBall(ballAt(0, 5), pointAt(-1, 5))).toEqual({ ok: false, reason: 'outside' });
    expect(moveBall(ballAt(8, 5), pointAt(9, 4))).toEqual({ ok: false, reason: 'outside' });
  });

  it('does not allow the same line to be drawn twice, in either direction', () => {
    const first = kick(newGame(), pointAt(4, 4)).state;
    const second = kick(first, pointAt(5, 4)).state;

    expect(moveBall(second, pointAt(4, 4))).toEqual({ ok: false, reason: 'edgeUsed' });
    expect(legalDestinations(second)).not.toContainEqual(pointAt(4, 4));
  });

  it('never changes the state it was given', () => {
    const state = newGame();
    kick(state, pointAt(4, 4));

    expect(state.ball).toEqual(pointAt(4, 5));
    expect(state.history).toEqual([]);
  });

  it('counts the moves each player has made', () => {
    const state = kick(kick(newGame(), pointAt(4, 4)).state, pointAt(4, 3)).state;

    expect(movesBy(state, 1)).toBe(1);
    expect(movesBy(state, 2)).toBe(1);
  });

  it('knows the direction of a step', () => {
    expect(directionBetween(pointAt(4, 5), pointAt(5, 4))).toBe('upRight');
    expect(directionBetween(pointAt(4, 5), pointAt(4, 6))).toBe('down');
    expect(directionBetween(pointAt(4, 5), pointAt(6, 5))).toBeNull();
  });
});

describe('boundaries and bounces', () => {
  it('cannot cross the touchline', () => {
    const state = ballAt(1, 5);
    const onTheLine = kick(state, pointAt(0, 5)).state;

    expect(
      legalDestinations(onTheLine).some((point) => point.column === 0 && point.row === 4)
    ).toBe(false);
    expect(
      legalDestinations(onTheLine).some((point) => point.column === 0 && point.row === 6)
    ).toBe(false);
  });

  it('gives another kick when the ball reaches the boundary', () => {
    const { bounced, state } = kick(ballAt(1, 5), pointAt(0, 5));

    expect(bounced).toBe(true);
    expect(state.turn).toBe(1);
  });

  it('gives another kick when the ball reaches a point that a line already touches', () => {
    const first = kick(newGame(), pointAt(5, 4)).state;
    const second = kick(first, pointAt(5, 3)).state;
    // Player 1 now kicks from 5,3 back to a point that already has a line: the centre of the first move.
    const third = kick(second, pointAt(4, 4)).state;
    const bounce = kick(third, pointAt(5, 4));

    expect(bounce.bounced).toBe(true);
    expect(bounce.state.turn).toBe(2);
  });

  it('does not bounce on a fresh point', () => {
    expect(kick(newGame(), pointAt(4, 4)).bounced).toBe(false);
  });

  it('does not bounce in the open middle of a goal mouth', () => {
    expect(kick(ballAt(4, 1), pointAt(4, 0)).bounced).toBe(false);
  });
});

describe('scoring', () => {
  it('is a goal for player 1 when the ball enters the top goal', () => {
    const { state } = kick(ballAt(4, 0), pointAt(4, TOP_GOAL_ROW));

    expect(state.status).toBe('won');
    expect(state.winner).toBe(1);
    expect(state.endReason).toBe('goal');
    expect(moveBall(state, pointAt(4, 0))).toEqual({ ok: false, reason: 'finished' });
    expect(legalDestinations(state)).toEqual([]);
  });

  it('is a goal for player 2 when the ball enters the bottom goal, whoever kicked it', () => {
    const { state } = kick(ballAt(4, 10, 1), pointAt(3, BOTTOM_GOAL_ROW));

    expect(state.winner).toBe(2);
  });

  it('is an own goal when a player kicks the ball into the goal they defend', () => {
    const { state } = kick(ballAt(4, 0, 2), pointAt(4, TOP_GOAL_ROW));

    expect(state.winner).toBe(1);
  });

  it('can reach the goal from the corner posts diagonally but not straight along the post', () => {
    const post = ballAt(3, 0);

    expect(moveBall(post, pointAt(3, TOP_GOAL_ROW))).toEqual({ ok: false, reason: 'edgeUsed' });
    expect(moveBall(post, pointAt(4, TOP_GOAL_ROW)).ok).toBe(true);
  });
});

describe('being trapped', () => {
  it('loses the game for the player who has no move left', () => {
    // The ball is in a corner of the pitch with every line out of it already drawn but one.
    const corner = ballAt(1, 1, 2);

    const used = [
      edgeKey(pointAt(1, 1), pointAt(0, 1)),
      edgeKey(pointAt(1, 1), pointAt(0, 0)),
      edgeKey(pointAt(1, 1), pointAt(1, 0)),
      edgeKey(pointAt(1, 1), pointAt(2, 0)),
      edgeKey(pointAt(1, 1), pointAt(0, 2)),
      edgeKey(pointAt(1, 1), pointAt(1, 2)),
      edgeKey(pointAt(1, 1), pointAt(2, 2)),
    ];

    const state: PaperSoccerState = {
      ...corner,
      ball: pointAt(2, 1),
      turn: 2,
      usedEdges: [...corner.usedEdges, ...used],
    };

    const { state: after } = kick(state, pointAt(1, 1));

    expect(after.status).toBe('won');
    expect(after.endReason).toBe('stuck');
    expect(after.winner).toBe(1);
  });
});

describe('chooseCpuKick', () => {
  it('scores when the goal is one kick away', () => {
    const nearGoal = { ...newGame(), ball: { column: 4, row: 10 }, turn: 2 as const };

    expect(chooseCpuKick(nearGoal, 'easy', () => 0.99)?.row).toBe(BOTTOM_GOAL_ROW);
  });
});
