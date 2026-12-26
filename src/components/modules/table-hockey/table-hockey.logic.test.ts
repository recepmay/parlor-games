import { describe, expect, it } from 'vitest';

import {
  advance,
  CENTRE_LINE,
  type Controls,
  FIELD_HEIGHT,
  FIELD_WIDTH,
  IDLE_CONTROLS,
  newMatch,
  PADDLE_RADIUS,
  paddleLimits,
  PUCK_RADIUS,
  SCORE_LIMIT,
  type TableHockeyState,
  targetControl,
} from './table-hockey.logic';

/** A match with the puck set to a position and velocity, so each test sets up only what it checks. */
function withPuck(
  horizontal: number,
  vertical: number,
  velocityHorizontal = 0,
  velocityVertical = 0,
  base = newMatch()
): TableHockeyState {
  return {
    ...base,
    puck: {
      position: { horizontal, vertical },
      velocity: { horizontal: velocityHorizontal, vertical: velocityVertical },
    },
  };
}

const run = (state: TableHockeyState, seconds: number, controls: Controls = IDLE_CONTROLS) =>
  advance(state, seconds, controls);

describe('a new match', () => {
  it('starts at nil-nil with the puck resting on the half of the player who serves', () => {
    const first = newMatch(1);
    const second = newMatch(2);

    expect(first.scores).toEqual({ 1: 0, 2: 0 });
    expect(first.status).toBe('playing');
    expect(first.puck.position.vertical).toBeGreaterThan(CENTRE_LINE);
    expect(second.puck.position.vertical).toBeLessThan(CENTRE_LINE);
    expect(first.puck.velocity).toEqual({ horizontal: 0, vertical: 0 });
  });

  it('keeps a resting puck where it is', () => {
    const state = newMatch();

    expect(run(state, 2).puck.position).toEqual(state.puck.position);
  });
});

describe('the paddles', () => {
  it('move with the keyboard directions', () => {
    const state = newMatch();

    const after = run(state, 0.1, {
      ...IDLE_CONTROLS,
      1: { horizontal: 1, kind: 'direction', vertical: 0 },
    });

    expect(after.paddles[1].position.horizontal).toBeGreaterThan(
      state.paddles[1].position.horizontal
    );
    expect(after.paddles[2].position).toEqual(state.paddles[2].position);
  });

  it('follow a finger or mouse, but no faster than a hand can move', () => {
    const state = newMatch();

    const after = run(state, 0.05, {
      ...IDLE_CONTROLS,
      1: targetControl(FIELD_WIDTH, FIELD_HEIGHT),
    });

    const travelled = after.paddles[1].position.horizontal - state.paddles[1].position.horizontal;

    expect(travelled).toBeGreaterThan(0);
    expect(travelled).toBeLessThan(60);
  });

  it('reach a target in time', () => {
    const after = run(newMatch(), 2, { ...IDLE_CONTROLS, 1: targetControl(100, 400) });

    expect(after.paddles[1].position.horizontal).toBeCloseTo(100, 0);
    expect(after.paddles[1].position.vertical).toBeCloseTo(400, 0);
  });

  it('can never cross the centre line, whatever the player does', () => {
    const upward: Controls = { 1: targetControl(160, 0), 2: targetControl(160, FIELD_HEIGHT) };
    const after = run(newMatch(), 3, upward);

    expect(after.paddles[1].position.vertical).toBeGreaterThanOrEqual(paddleLimits(1).top);
    expect(after.paddles[1].position.vertical).toBeGreaterThan(CENTRE_LINE);
    expect(after.paddles[2].position.vertical).toBeLessThanOrEqual(paddleLimits(2).bottom);
    expect(after.paddles[2].position.vertical).toBeLessThan(CENTRE_LINE);
  });

  it('stay inside the table sideways and at the ends', () => {
    const after = run(newMatch(), 5, {
      1: targetControl(-500, 9000),
      2: targetControl(9000, -500),
    });

    expect(after.paddles[1].position.horizontal).toBe(PADDLE_RADIUS);
    expect(after.paddles[1].position.vertical).toBe(FIELD_HEIGHT - PADDLE_RADIUS);
    expect(after.paddles[2].position.horizontal).toBe(FIELD_WIDTH - PADDLE_RADIUS);
    expect(after.paddles[2].position.vertical).toBe(PADDLE_RADIUS);
  });

  it('do not move when idle', () => {
    const state = newMatch();

    expect(run(state, 1).paddles).toEqual(state.paddles);
  });
});

describe('the puck', () => {
  it('slows down gradually', () => {
    const after = run(withPuck(160, 240, 0, 300), 0.5);

    expect(Math.abs(after.puck.velocity.vertical)).toBeLessThan(300);
    expect(Math.abs(after.puck.velocity.vertical)).toBeGreaterThan(200);
  });

  it('bounces off the side walls and loses a little speed', () => {
    const after = run(withPuck(PUCK_RADIUS + 2, 240, -400, 0), 0.1);

    expect(after.puck.velocity.horizontal).toBeGreaterThan(0);
    expect(after.puck.velocity.horizontal).toBeLessThan(400);
    expect(after.puck.position.horizontal).toBeGreaterThanOrEqual(PUCK_RADIUS);
  });

  it('bounces off the end wall beside the goal', () => {
    const after = run(withPuck(30, PUCK_RADIUS + 2, 0, -400), 0.1);

    expect(after.puck.velocity.vertical).toBeGreaterThan(0);
    expect(after.puck.position.vertical).toBeGreaterThanOrEqual(PUCK_RADIUS);
    expect(after.scores).toEqual({ 1: 0, 2: 0 });
  });

  it('is bounced away by a paddle, faster when the paddle is moving into it', () => {
    const base = newMatch();

    const puckAbove = withPuck(
      base.paddles[1].position.horizontal,
      base.paddles[1].position.vertical - 45,
      0,
      300
    );

    const still = run(puckAbove, 0.2);

    const swinging = run(puckAbove, 0.2, {
      ...IDLE_CONTROLS,
      1: targetControl(base.paddles[1].position.horizontal, 100),
    });

    expect(still.puck.velocity.vertical).toBeLessThan(0);
    expect(swinging.puck.velocity.vertical).toBeLessThan(still.puck.velocity.vertical);
  });

  it('never goes through a paddle, even when it is very fast', () => {
    const base = newMatch();

    const fast = withPuck(
      base.paddles[1].position.horizontal,
      base.paddles[1].position.vertical - 150,
      0,
      900
    );

    const after = run(fast, 0.5);

    expect(after.puck.velocity.vertical).toBeLessThan(0);
    expect(after.scores).toEqual({ 1: 0, 2: 0 });
  });

  it('does not travel faster than the speed limit', () => {
    const after = run(withPuck(160, 240, 5000, 5000), 0.01);

    expect(
      Math.hypot(after.puck.velocity.horizontal, after.puck.velocity.vertical)
    ).toBeLessThanOrEqual(951);
  });
});

describe('goals', () => {
  it('scores for player 1 when the puck goes into the top goal', () => {
    const after = run(withPuck(FIELD_WIDTH / 2, 20, 0, -500), 0.2);

    expect(after.scores).toEqual({ 1: 1, 2: 0 });
    expect(after.lastGoalBy).toBe(1);
  });

  it('scores for player 2 when the puck goes into the bottom goal', () => {
    const after = run(withPuck(FIELD_WIDTH / 2 + 20, FIELD_HEIGHT - 20, 0, 500), 0.2);

    expect(after.scores).toEqual({ 1: 0, 2: 1 });
  });

  it('puts the puck back on the half of the player who was scored against, and rests before play restarts', () => {
    const scored = run(withPuck(FIELD_WIDTH / 2, 20, 0, -500), 0.2);

    expect(scored.puck.position.vertical).toBeLessThan(CENTRE_LINE);
    expect(scored.puck.velocity).toEqual({ horizontal: 0, vertical: 0 });
    expect(scored.pauseSeconds).toBeGreaterThan(0);
    expect(run(scored, 0.3).puck.position).toEqual(scored.puck.position);
    expect(run(scored, 1.5).pauseSeconds).toBe(0);
  });

  it('only counts a goal through the gap, not past the posts', () => {
    const after = run(withPuck(FIELD_WIDTH / 2 + 80, 20, 0, -500), 0.2);

    expect(after.scores).toEqual({ 1: 0, 2: 0 });
  });

  it('ends the match at the score limit, with the winner, and then stops moving', () => {
    const base = newMatch();

    const matchPoint: TableHockeyState = {
      ...withPuck(FIELD_WIDTH / 2, 20, 0, -500, base),
      scores: { 1: SCORE_LIMIT - 1, 2: 3 },
    };

    const done = run(matchPoint, 0.2);

    expect(done.status).toBe('finished');
    expect(done.winner).toBe(1);
    expect(done.scores).toEqual({ 1: SCORE_LIMIT, 2: 3 });
    expect(run(done, 1)).toBe(done);
  });

  it('does not end the match one goal short', () => {
    const base = newMatch();

    const almost: TableHockeyState = {
      ...withPuck(FIELD_WIDTH / 2, 20, 0, -500, base),
      scores: { 1: SCORE_LIMIT - 2, 2: 0 },
    };

    expect(run(almost, 0.2).status).toBe('playing');
  });
});

describe('purity', () => {
  it('never changes the state it was given, and gives the same result every time', () => {
    const state = withPuck(100, 200, 120, -80);
    const copy = JSON.stringify(state);
    const controls: Controls = { ...IDLE_CONTROLS, 1: targetControl(50, 400) };

    const first = run(state, 0.4, controls);
    const second = run(state, 0.4, controls);

    expect(JSON.stringify(state)).toBe(copy);
    expect(first).toEqual(second);
  });
});
