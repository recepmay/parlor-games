import { clamp } from '@/libraries/utilities/game/collision';
import { opponentOf, type Player } from '@/libraries/utilities/game/two-player';

export const FIELD_WIDTH = 320;
export const FIELD_HEIGHT = 480;
export const CENTRE_LINE = FIELD_HEIGHT / 2;
export const GOAL_WIDTH = 120;
export const PADDLE_RADIUS = 24;
export const PUCK_RADIUS = 13;
export const SCORE_LIMIT = 5;

const PADDLE_MAX_SPEED = 1100;
const KEYBOARD_SPEED = 340;
const WALL_BOUNCE = 0.92;
const PADDLE_BOUNCE = 0.95;
const PUCK_DRAG_PER_SECOND = 0.3;
const PUCK_MAX_SPEED = 950;

/** How long the puck rests after a goal before play carries on. */
const GOAL_PAUSE_SECONDS = 0.9;

/** Time steps are cut up to this size, so that a fast puck cannot jump over a paddle. */
const MAX_STEP_SECONDS = 1 / 120;

export type Controls = Readonly<Record<Player, PaddleControl>>;

/** What a player is doing with their paddle right now. */
export type PaddleControl =
  | { horizontal: -1 | 0 | 1; kind: 'direction'; vertical: -1 | 0 | 1 }
  | { horizontal: number; kind: 'target'; vertical: number }
  | { kind: 'idle' };

export interface PaddleState {
  position: Vector;
  velocity: Vector;
}

export interface TableHockeyState {
  /** Who scored last, until play carries on. */
  lastGoalBy: null | Player;
  paddles: Readonly<Record<Player, PaddleState>>;
  /** Seconds left of the rest after a goal. While this is above zero the puck does not move. */
  pauseSeconds: number;
  puck: PaddleState;
  scores: Readonly<Record<Player, number>>;
  status: 'finished' | 'playing';
  winner: null | Player;
}

export interface Vector {
  horizontal: number;
  vertical: number;
}

export const IDLE_CONTROLS: Controls = { 1: { kind: 'idle' }, 2: { kind: 'idle' } };

/** Player 1 defends the bottom half, player 2 the top half. */
export const paddleLimits = (player: Player) =>
  player === 1
    ? { bottom: FIELD_HEIGHT - PADDLE_RADIUS, top: CENTRE_LINE + PADDLE_RADIUS }
    : { bottom: CENTRE_LINE - PADDLE_RADIUS, top: PADDLE_RADIUS };

const restingPaddle = (player: Player): PaddleState => ({
  position: {
    horizontal: FIELD_WIDTH / 2,
    vertical: player === 1 ? FIELD_HEIGHT - PADDLE_RADIUS * 2.5 : PADDLE_RADIUS * 2.5,
  },
  velocity: { horizontal: 0, vertical: 0 },
});

/** The puck waits in the half of the player who was just scored against. */
const servedPuck = (concededBy: Player): PaddleState => ({
  position: {
    horizontal: FIELD_WIDTH / 2,
    vertical: concededBy === 1 ? CENTRE_LINE + 90 : CENTRE_LINE - 90,
  },
  velocity: { horizontal: 0, vertical: 0 },
});

export function newMatch(firstServe: Player = 1): TableHockeyState {
  return {
    lastGoalBy: null,
    paddles: { 1: restingPaddle(1), 2: restingPaddle(2) },
    pauseSeconds: 0,
    puck: servedPuck(firstServe),
    scores: { 1: 0, 2: 0 },
    status: 'playing',
    winner: null,
  };
}

const speedOf = (vector: Vector) => Math.hypot(vector.horizontal, vector.vertical);

/** Pushes the puck out of a paddle it overlaps and bounces it off, adding some of the paddle's own movement. */
function bounceOffPaddle(puck: PaddleState, paddle: PaddleState): PaddleState {
  const offsetHorizontal = puck.position.horizontal - paddle.position.horizontal;
  const offsetVertical = puck.position.vertical - paddle.position.vertical;
  const distance = Math.hypot(offsetHorizontal, offsetVertical);
  const touching = PADDLE_RADIUS + PUCK_RADIUS;
  if (distance >= touching) return puck;
  // When the centres coincide there is no direction to push in, so push straight up the table.
  const normalHorizontal = distance === 0 ? 0 : offsetHorizontal / distance;
  const normalVertical = distance === 0 ? -1 : offsetVertical / distance;

  const position = {
    horizontal: paddle.position.horizontal + normalHorizontal * touching,
    vertical: paddle.position.vertical + normalVertical * touching,
  };

  const relativeSpeed =
    (puck.velocity.horizontal - paddle.velocity.horizontal) * normalHorizontal +
    (puck.velocity.vertical - paddle.velocity.vertical) * normalVertical;

  if (relativeSpeed >= 0) return { ...puck, position };
  const impulse = -(1 + PADDLE_BOUNCE) * relativeSpeed;

  return {
    position,
    velocity: {
      horizontal: puck.velocity.horizontal + impulse * normalHorizontal,
      vertical: puck.velocity.vertical + impulse * normalVertical,
    },
  };
}

function movePaddle(
  player: Player,
  paddle: PaddleState,
  control: PaddleControl,
  seconds: number
): PaddleState {
  const limits = paddleLimits(player);
  let wanted: Vector = paddle.position;

  if (control.kind === 'direction') {
    const length = Math.hypot(control.horizontal, control.vertical) || 1;
    wanted = {
      horizontal:
        paddle.position.horizontal + (control.horizontal / length) * KEYBOARD_SPEED * seconds,
      vertical: paddle.position.vertical + (control.vertical / length) * KEYBOARD_SPEED * seconds,
    };
  } else if (control.kind === 'target') {
    // A paddle follows a finger or mouse, but no faster than a real hand could move it.
    const gapHorizontal = control.horizontal - paddle.position.horizontal;
    const gapVertical = control.vertical - paddle.position.vertical;
    const distance = Math.hypot(gapHorizontal, gapVertical);
    const reach = Math.min(distance, PADDLE_MAX_SPEED * seconds);
    const scale = distance === 0 ? 0 : reach / distance;
    wanted = {
      horizontal: paddle.position.horizontal + gapHorizontal * scale,
      vertical: paddle.position.vertical + gapVertical * scale,
    };
  }

  const position = {
    horizontal: clamp(wanted.horizontal, PADDLE_RADIUS, FIELD_WIDTH - PADDLE_RADIUS),
    vertical: clamp(wanted.vertical, limits.top, limits.bottom),
  };

  return {
    position,
    velocity: {
      horizontal: (position.horizontal - paddle.position.horizontal) / seconds,
      vertical: (position.vertical - paddle.position.vertical) / seconds,
    },
  };
}

const isInsideGoalMouth = (horizontal: number) =>
  Math.abs(horizontal - FIELD_WIDTH / 2) <= GOAL_WIDTH / 2 - PUCK_RADIUS;

/** Moves the match on by a short time. The state that was passed in is never changed. */
export function advance(
  state: TableHockeyState,
  seconds: number,
  controls: Controls
): TableHockeyState {
  if (state.status === 'finished' || seconds <= 0) return state;
  let current = state;
  let remaining = seconds;

  while (remaining > 0 && current.status === 'playing') {
    const slice = Math.min(MAX_STEP_SECONDS, remaining);
    current = stepOnce(current, controls, slice);
    remaining -= slice;
  }

  return current;
}

function limitSpeed(velocity: Vector): Vector {
  const speed = speedOf(velocity);
  if (speed <= PUCK_MAX_SPEED) return velocity;
  const scale = PUCK_MAX_SPEED / speed;

  return { horizontal: velocity.horizontal * scale, vertical: velocity.vertical * scale };
}

function scoreGoal(state: TableHockeyState, scorer: Player): TableHockeyState {
  const scores = { ...state.scores, [scorer]: state.scores[scorer] + 1 };
  const base = { ...state, lastGoalBy: scorer, scores };

  if (scores[scorer] >= SCORE_LIMIT) {
    return { ...base, puck: servedPuck(opponentOf(scorer)), status: 'finished', winner: scorer };
  }

  return { ...base, pauseSeconds: GOAL_PAUSE_SECONDS, puck: servedPuck(opponentOf(scorer)) };
}

function stepOnce(state: TableHockeyState, controls: Controls, seconds: number): TableHockeyState {
  const paddles = {
    1: movePaddle(1, state.paddles[1], controls[1], seconds),
    2: movePaddle(2, state.paddles[2], controls[2], seconds),
  };

  if (state.pauseSeconds > 0) {
    return { ...state, paddles, pauseSeconds: Math.max(0, state.pauseSeconds - seconds) };
  }

  const drag = Math.max(0, 1 - PUCK_DRAG_PER_SECOND * seconds);
  let puck: PaddleState = {
    position: {
      horizontal: state.puck.position.horizontal + state.puck.velocity.horizontal * seconds,
      vertical: state.puck.position.vertical + state.puck.velocity.vertical * seconds,
    },
    velocity: {
      horizontal: state.puck.velocity.horizontal * drag,
      vertical: state.puck.velocity.vertical * drag,
    },
  };

  // Side walls.
  if (
    puck.position.horizontal < PUCK_RADIUS ||
    puck.position.horizontal > FIELD_WIDTH - PUCK_RADIUS
  ) {
    const rightSide = puck.position.horizontal > FIELD_WIDTH / 2;
    puck = {
      position: {
        ...puck.position,
        horizontal: rightSide ? FIELD_WIDTH - PUCK_RADIUS : PUCK_RADIUS,
      },
      velocity: { ...puck.velocity, horizontal: -puck.velocity.horizontal * WALL_BOUNCE },
    };
  }

  // End walls, which have a gap for the goal.
  const throughGoalMouth = isInsideGoalMouth(puck.position.horizontal);

  if (puck.position.vertical < PUCK_RADIUS && !throughGoalMouth) {
    puck = {
      position: { ...puck.position, vertical: PUCK_RADIUS },
      velocity: { ...puck.velocity, vertical: -puck.velocity.vertical * WALL_BOUNCE },
    };
  } else if (puck.position.vertical > FIELD_HEIGHT - PUCK_RADIUS && !throughGoalMouth) {
    puck = {
      position: { ...puck.position, vertical: FIELD_HEIGHT - PUCK_RADIUS },
      velocity: { ...puck.velocity, vertical: -puck.velocity.vertical * WALL_BOUNCE },
    };
  }

  const settled = { ...state, paddles };
  if (puck.position.vertical < -PUCK_RADIUS) return scoreGoal(settled, 1);
  if (puck.position.vertical > FIELD_HEIGHT + PUCK_RADIUS) return scoreGoal(settled, 2);

  puck = bounceOffPaddle(puck, paddles[1]);
  puck = bounceOffPaddle(puck, paddles[2]);

  return { ...settled, puck: { ...puck, velocity: limitSpeed(puck.velocity) } };
}

/** A control for a paddle that goes towards a point, such as a finger. */
export const targetControl = (horizontal: number, vertical: number): PaddleControl => ({
  horizontal,
  kind: 'target',
  vertical,
});
