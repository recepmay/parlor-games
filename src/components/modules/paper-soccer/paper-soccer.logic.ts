import type { Difficulty } from '@/types/game';

import { chooseTurnMove, type TurnGame } from '@/libraries/utilities/game/turn-search';
import { opponentOf, type Player } from '@/libraries/utilities/game/two-player';

/** The pitch is nine points wide and eleven points long, with a goal mouth three points wide at each end. */
export const LAST_COLUMN = 8;
export const LAST_ROW = 10;
export const GOAL_FIRST_COLUMN = 3;
export const GOAL_LAST_COLUMN = 5;

/** Player 1 attacks the goal above the pitch, player 2 the goal below it. */
export const TOP_GOAL_ROW = -1;
export const BOTTOM_GOAL_ROW = LAST_ROW + 1;

export interface BallMove {
  from: Point;
  player: Player;
  to: Point;
}

export type MoveResult =
  | { bounced: boolean; ok: true; state: PaperSoccerState }
  | { ok: false; reason: 'edgeUsed' | 'finished' | 'notAdjacent' | 'outside' };

export interface PaperSoccerState {
  ball: Point;
  endReason: 'goal' | 'stuck' | null;
  history: readonly BallMove[];
  status: 'playing' | 'won';
  turn: Player;
  /** The lines that have been drawn, including the boundary of the pitch, as keys from `edgeKey`. */
  usedEdges: readonly string[];
  winner: null | Player;
}

export interface Point {
  column: number;
  row: number;
}

/** The eight directions the ball can travel in. */
const DIRECTIONS = [
  { column: -1, name: 'upLeft', row: -1 },
  { column: 0, name: 'up', row: -1 },
  { column: 1, name: 'upRight', row: -1 },
  { column: -1, name: 'left', row: 0 },
  { column: 1, name: 'right', row: 0 },
  { column: -1, name: 'downLeft', row: 1 },
  { column: 0, name: 'down', row: 1 },
  { column: 1, name: 'downRight', row: 1 },
] as const;

export type DirectionName = (typeof DIRECTIONS)[number]['name'];

export const pointKey = (point: Point) => `${point.column},${point.row}`;

export function edgeKey(first: Point, second: Point) {
  const [low, high] = [pointKey(first), pointKey(second)].sort();

  return `${low}|${high}`;
}

const isGoalColumn = (column: number) => column >= GOAL_FIRST_COLUMN && column <= GOAL_LAST_COLUMN;

export function newGame(): PaperSoccerState {
  return {
    ball: { column: LAST_COLUMN / 2, row: LAST_ROW / 2 },
    endReason: null,
    history: [],
    status: 'playing',
    turn: 1,
    usedEdges: boundaryEdges(),
    winner: null,
  };
}

/** Whether a point is on the pitch or in one of the goals. */
export function pointExists(point: Point): boolean {
  if (!Number.isInteger(point.column) || !Number.isInteger(point.row)) return false;
  if (point.row === TOP_GOAL_ROW || point.row === BOTTOM_GOAL_ROW)
    return isGoalColumn(point.column);

  return (
    point.column >= 0 && point.column <= LAST_COLUMN && point.row >= 0 && point.row <= LAST_ROW
  );
}

/** The lines already drawn before the first kick: the touchlines, the goal lines either side of each goal, and the goals themselves. */
function boundaryEdges(): string[] {
  const edges: string[] = [];
  const add = (first: Point, second: Point) => edges.push(edgeKey(first, second));

  for (let row = 0; row < LAST_ROW; row++) {
    add({ column: 0, row }, { column: 0, row: row + 1 });
    add({ column: LAST_COLUMN, row }, { column: LAST_COLUMN, row: row + 1 });
  }

  for (const row of [0, LAST_ROW]) {
    for (let column = 0; column < LAST_COLUMN; column++) {
      const insideGoalMouth = column >= GOAL_FIRST_COLUMN && column < GOAL_LAST_COLUMN;
      if (!insideGoalMouth) add({ column, row }, { column: column + 1, row });
    }
  }

  for (const [goalRow, lineRow] of [
    [TOP_GOAL_ROW, 0],
    [BOTTOM_GOAL_ROW, LAST_ROW],
  ] as const) {
    add({ column: GOAL_FIRST_COLUMN, row: goalRow }, { column: GOAL_FIRST_COLUMN, row: lineRow });
    add({ column: GOAL_LAST_COLUMN, row: goalRow }, { column: GOAL_LAST_COLUMN, row: lineRow });

    for (let column = GOAL_FIRST_COLUMN; column < GOAL_LAST_COLUMN; column++) {
      add({ column, row: goalRow }, { column: column + 1, row: goalRow });
    }
  }

  return edges;
}

const hasLineAt = (usedEdges: readonly string[], point: Point) => {
  const key = pointKey(point);

  return usedEdges.some((edge) => edge.split('|').includes(key));
};

/** Where the ball may go next from where it is. */
export function legalDestinations(state: PaperSoccerState): Point[] {
  if (state.status !== 'playing') return [];
  const drawn = new Set(state.usedEdges);

  return DIRECTIONS.map((direction) => ({
    column: state.ball.column + direction.column,
    row: state.ball.row + direction.row,
  })).filter((point) => pointExists(point) && !drawn.has(edgeKey(state.ball, point)));
}

export const directionBetween = (from: Point, to: Point): DirectionName | null =>
  DIRECTIONS.find(
    (direction) =>
      direction.column === to.column - from.column && direction.row === to.row - from.row
  )?.name ?? null;

/** Kicks the ball one step. The state that was passed in is never changed. */
export function moveBall(state: PaperSoccerState, destination: Point): MoveResult {
  if (state.status !== 'playing') return { ok: false, reason: 'finished' };
  if (!pointExists(destination)) return { ok: false, reason: 'outside' };
  if (directionBetween(state.ball, destination) === null)
    return { ok: false, reason: 'notAdjacent' };
  if (state.usedEdges.includes(edgeKey(state.ball, destination)))
    return { ok: false, reason: 'edgeUsed' };

  const bounced = hasLineAt(state.usedEdges, destination);
  const usedEdges = [...state.usedEdges, edgeKey(state.ball, destination)];
  const history = [...state.history, { from: state.ball, player: state.turn, to: destination }];
  const moved: PaperSoccerState = { ...state, ball: destination, history, usedEdges };

  if (destination.row === TOP_GOAL_ROW || destination.row === BOTTOM_GOAL_ROW) {
    const winner: Player = destination.row === TOP_GOAL_ROW ? 1 : 2;

    return { bounced, ok: true, state: { ...moved, endReason: 'goal', status: 'won', winner } };
  }

  const next: PaperSoccerState = bounced ? moved : { ...moved, turn: opponentOf(state.turn) };

  if (legalDestinations(next).length === 0) {
    // The player to move is trapped, so the other player wins.
    return {
      bounced,
      ok: true,
      state: { ...next, endReason: 'stuck', status: 'won', winner: opponentOf(next.turn) },
    };
  }

  return { bounced, ok: true, state: next };
}

export const movesBy = (state: PaperSoccerState, player: Player) =>
  state.history.filter((move) => move.player === player).length;

const WIN_VALUE = 1000;
const ROW_VALUE = 10;

const TURN_GAME: TurnGame<PaperSoccerState, Point> = {
  listMoves: legalDestinations,
  play: (state, destination) => {
    const moved = moveBall(state, destination);

    return moved.ok ? moved.state : state;
  },
  score: (state, player) => {
    if (state.winner !== null) return state.winner === player ? WIN_VALUE : -WIN_VALUE;
    // Player 1 attacks upwards. Being near the middle column matters as the goal comes closer.
    const rowsTowardsTop = LAST_ROW / 2 - state.ball.row;
    const progress = player === 1 ? rowsTowardsTop : -rowsTowardsTop;
    const distanceFromMiddle = Math.abs(state.ball.column - LAST_COLUMN / 2);

    return progress * ROW_VALUE - Math.sign(progress) * distanceFromMiddle;
  },
  turnOf: (state) => state.turn,
};

/** Where the computer kicks the ball. It is asked again after a bounce. */
export const chooseCpuKick = (
  state: PaperSoccerState,
  difficulty: Difficulty,
  random?: () => number
): Point | undefined => chooseTurnMove(TURN_GAME, state, difficulty, random);
