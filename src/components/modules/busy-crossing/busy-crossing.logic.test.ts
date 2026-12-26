import { describe, expect, it } from 'vitest';

import {
  advance,
  CAR_WIDTH,
  COLUMNS,
  hazardOf,
  hop,
  type Lane,
  laneAt,
  newPlay,
  type Play,
  ROWS_BEHIND,
  RULES,
  scoreOf,
  VISIBLE_ROWS,
} from './busy-crossing.logic';

const rules = RULES.medium;
const middle = () => 0.5;

const grass = (row: number): Lane => ({ direction: 1, kind: 'grass', movers: [], row, speed: 0 });

const road = (
  row: number,
  movers: Lane['movers'],
  direction: Lane['direction'] = 1,
  speed = 2
): Lane => ({
  direction,
  kind: 'road',
  movers,
  row,
  speed,
});

const river = (
  row: number,
  movers: Lane['movers'],
  direction: Lane['direction'] = 1,
  speed = 1
): Lane => ({
  direction,
  kind: 'river',
  movers,
  row,
  speed,
});

/** A play with chosen lanes (rows 0 and up), the hedgehog on row 0 and in the middle. */
const playOn = (lanes: Lane[], overrides: Partial<Play> = {}): Play => ({
  ...newPlay(rules, middle),
  lanes: [grass(-2), grass(-1), ...lanes],
  nextRow: 1000,
  ...overrides,
});

describe('a new play', () => {
  it('starts on grass with the first lanes safe and lanes made well ahead', () => {
    const play = newPlay(rules, middle);

    expect([-2, -1, 0, 1, 2].map((row) => laneAt(play, row)?.kind)).toEqual([
      'grass',
      'grass',
      'grass',
      'grass',
      'grass',
    ]);
    expect(play.nextRow).toBeGreaterThanOrEqual(play.cameraRow + VISIBLE_ROWS);
    expect(play.hedgehogRow).toBe(0);
    expect(play.hedgehogX).toBe(Math.floor(COLUMNS / 2));
    expect(play.cameraRow).toBe(-ROWS_BEHIND);
    expect(scoreOf(play)).toBe(0);
  });

  it('puts vehicles on every road, logs on every river and nothing on grass', () => {
    const lanes = Array.from({ length: 30 }, () => newPlay(RULES.hard, Math.random).lanes).flat();

    expect(lanes.some((lane) => lane.kind === 'river')).toBe(true);

    for (const lane of lanes) {
      if (lane.kind === 'grass') expect(lane.movers).toHaveLength(0);
      else expect(lane.movers.length).toBeGreaterThan(0);
    }
  });

  it('has no rivers on the easy level', () => {
    let play = newPlay(RULES.easy, Math.random);

    for (let step = 0; step < 60; step++) {
      play = advance(
        { ...play, cameraRow: play.cameraRow + 5, status: 'playing' },
        0.001,
        RULES.easy,
        Math.random
      ).play;
    }

    expect(play.lanes.some((lane) => lane.kind === 'river')).toBe(false);
    expect(play.lanes.some((lane) => lane.kind === 'road')).toBe(true);
  });
});

describe('hopping', () => {
  it('moves one cell in each direction', () => {
    const play = playOn([grass(0), grass(1)]);

    expect(hop(play, 'up').play.hedgehogRow).toBe(1);
    expect(hop(play, 'left').play.hedgehogX).toBe(play.hedgehogX - 1);
    expect(hop(play, 'right').play.hedgehogX).toBe(play.hedgehogX + 1);
    expect(hop(hop(play, 'up').play, 'down').play.hedgehogRow).toBe(0);
  });

  it('stays inside the sides of the field', () => {
    let play = playOn([grass(0)], { hedgehogX: 0 });

    expect(hop(play, 'left').play).toBe(play);
    play = { ...play, hedgehogX: COLUMNS - 1 };
    expect(hop(play, 'right').play).toBe(play);
  });

  it('cannot hop back off the bottom of the screen', () => {
    const play = playOn([grass(0)], { cameraRow: 0 });

    expect(hop(play, 'down').play.hedgehogRow).toBe(0);
    expect(hop(playOn([grass(0)]), 'down').play.hedgehogRow).toBe(-1);
  });

  it('moves the camera forward only, keeping rows behind the hedgehog', () => {
    let play = playOn([grass(0), grass(1), grass(2), grass(3), grass(4)]);
    for (let hopCount = 0; hopCount < 4; hopCount++) play = hop(play, 'up').play;
    const cameraAfterFour = play.cameraRow;
    play = hop(play, 'down').play;

    expect(cameraAfterFour).toBe(4 - ROWS_BEHIND);
    expect(play.cameraRow).toBe(cameraAfterFour);
  });

  it('scores only for rows further than before', () => {
    const play = playOn([grass(0), grass(1), grass(2)]);

    const first = hop(play, 'up');
    const back = hop(first.play, 'down');
    const again = hop(back.play, 'up');
    const next = hop(again.play, 'up');

    expect(first.events).toEqual(['advanced']);
    expect(scoreOf(first.play)).toBe(1);
    expect(back.events).toEqual([]);
    expect(again.events).toEqual([]);
    expect(scoreOf(again.play)).toBe(1);
    expect(next.events).toEqual(['advanced']);
    expect(scoreOf(next.play)).toBe(2);
  });

  it('does nothing after the game is over', () => {
    const over = { ...playOn([grass(0)]), status: 'lost' as const };

    expect(hop(over, 'up').play).toBe(over);
  });
});

describe('roads', () => {
  it('is safe between the vehicles and fatal under one', () => {
    const clear = playOn([grass(0), road(1, [{ width: CAR_WIDTH, x: 0 }])]);
    const blocked = playOn([grass(0), road(1, [{ width: CAR_WIDTH, x: clear.hedgehogX - 0.4 }])]);

    expect(hop(clear, 'up').events).toEqual(['advanced']);
    expect(hop(clear, 'up').play.status).toBe('playing');
    expect(hop(blocked, 'up').events).toEqual(['advanced', 'crashed']);
    expect(hop(blocked, 'up').play.status).toBe('lost');
  });

  it('runs the hedgehog over when a vehicle arrives', () => {
    const start = hop(playOn([grass(0), road(1, [{ width: CAR_WIDTH, x: 0 }], 1, 3)]), 'up').play;
    let play = start;
    let crashed = false;

    for (let frame = 0; frame < 60 && !crashed; frame++) {
      const result = advance(play, 0.05, rules, middle);
      play = result.play;
      crashed = result.events.includes('crashed');
    }

    expect(crashed).toBe(true);
    expect(play.status).toBe('lost');
  });

  it('wraps vehicles round so that the road never empties', () => {
    let play = playOn([road(0, [{ width: CAR_WIDTH, x: 5 }], 1, 4)], {
      hedgehogRow: -1,
      hedgehogX: 0,
    });
    for (let frame = 0; frame < 100; frame++) play = advance(play, 0.1, rules, middle).play;

    const mover = laneAt(play, 0)!.movers[0]!;
    expect(mover.x).toBeGreaterThanOrEqual(-4);
    expect(mover.x).toBeLessThan(COLUMNS + 4);
  });
});

describe('rivers', () => {
  const logUnderHedgehog = () => river(1, [{ width: 3, x: 3 }], 1, 1);

  it('is safe on a log and deadly in the water', () => {
    const onLog = playOn([grass(0), logUnderHedgehog()]);
    const inWater = playOn([grass(0), river(1, [{ width: 2, x: 7 }])]);

    expect(hop(onLog, 'up').play.status).toBe('playing');
    expect(hop(inWater, 'up').events).toEqual(['advanced', 'drowned']);
    expect(hazardOf(hop(inWater, 'up').play)).toBe('drowned');
  });

  it('carries the hedgehog along with the log', () => {
    const play = hop(playOn([grass(0), logUnderHedgehog()]), 'up').play;

    const later = advance(play, 0.5, rules, middle).play;

    expect(later.hedgehogX).toBeCloseTo(play.hedgehogX + 0.5, 5);
    expect(later.status).toBe('playing');
  });

  it('drowns the hedgehog when there is no log under it any more', () => {
    const onLog = hop(playOn([grass(0), logUnderHedgehog()]), 'up').play;

    const withoutLog = {
      ...onLog,
      lanes: onLog.lanes.map((lane) => (lane.row === 1 ? { ...lane, movers: [] } : lane)),
    };

    const result = advance(withoutLog, 0.05, rules, middle);

    expect(result.events).toEqual(['drowned']);
    expect(result.play.status).toBe('lost');
  });

  it('ends the run when a log carries the hedgehog off the side', () => {
    const onLog = hop(playOn([grass(0), river(1, [{ width: 3, x: 3 }], 1, 6)]), 'up').play;

    // The log is then moved to the right-hand edge, with the hedgehog on it, so that it floats off the field.
    const atEdge = onLog.lanes.map((lane) =>
      lane.row === 1 ? { ...lane, movers: [{ width: 5, x: COLUMNS - 3 }] } : lane
    );

    let play = { ...onLog, hedgehogX: COLUMNS - 1, lanes: atEdge };
    const events: string[] = [];

    for (let frame = 0; frame < 20 && play.status === 'playing'; frame++) {
      const result = advance(play, 0.1, rules, middle);
      play = result.play;
      events.push(...result.events);
    }

    expect(play.status).toBe('lost');
    expect(events).toEqual(['carried']);
  });

  it('settles on a whole column when it hops from a log back onto land', () => {
    const onLog = { ...hop(playOn([grass(0), logUnderHedgehog(), grass(2)]), 'up').play };
    const drifted = { ...onLog, hedgehogX: onLog.hedgehogX + 0.4 };

    expect(hop(drifted, 'up').play.hedgehogX).toBe(Math.round(drifted.hedgehogX));
  });
});

describe('difficulty', () => {
  const speedOfRoadAt = (row: number, level: keyof typeof RULES) => {
    let play = newPlay(RULES[level], middle);
    play = { ...play, cameraRow: row - 3, status: 'playing' };
    play = advance(play, 0.001, RULES[level], () => 0.99).play;
    const lanes = play.lanes.filter((lane) => lane.kind === 'road' && lane.row >= row);

    return lanes[0]?.speed ?? 0;
  };

  it('speeds the traffic up the further the hedgehog goes', () => {
    expect(speedOfRoadAt(60, 'medium')).toBeGreaterThan(speedOfRoadAt(6, 'medium'));
  });

  it('is harder on higher levels', () => {
    expect(RULES.hard.goal).toBeGreaterThan(RULES.easy.goal);
    expect(RULES.hard.roadGap).toBeLessThan(RULES.easy.roadGap);
    expect(RULES.hard.speedScale).toBeGreaterThan(RULES.easy.speedScale);
    expect(RULES.hard.riverChance).toBeGreaterThan(RULES.easy.riverChance);
  });
});

describe('the course', () => {
  it('keeps making lanes ahead and forgets the lanes far behind', () => {
    let play = newPlay(rules, Math.random);

    for (let step = 0; step < 30; step++) {
      play = { ...play, cameraRow: play.cameraRow + 1, status: 'playing' };
      play = advance(play, 0.001, rules, Math.random).play;
    }

    expect(play.nextRow).toBeGreaterThanOrEqual(play.cameraRow + VISIBLE_ROWS);
    expect(play.lanes.every((lane) => lane.row >= play.cameraRow - 2)).toBe(true);
  });
});
