import { describe, expect, it } from 'vitest';

import {
  advance,
  FIELD_HEIGHT,
  FIELD_WIDTH,
  gapSize,
  GLIDER_RADIUS,
  GLIDER_X,
  GROUND_HEIGHT,
  hitsAnything,
  lift,
  newPlay,
  type Pillar,
  PILLAR_WIDTH,
  pillarSpeed,
  type Play,
  RULES,
} from './gap-glider.logic';

const rules = RULES.medium;
const MIDDLE = () => 0.5;
const PLAY_HEIGHT = FIELD_HEIGHT - GROUND_HEIGHT;
const openPillar = (x: number): Pillar => ({ gapSize: 140, gapTop: 150, scored: false, x });

const withPillars = (pillars: Pillar[], overrides: Partial<Play> = {}): Play => ({
  ...newPlay(),
  gliderY: 220,
  pillars,
  ...overrides,
});

describe('gravity and liftping', () => {
  it('pulls the glider down faster and faster', () => {
    const first = advance(newPlay(), 0.1, rules, MIDDLE).play;
    const second = advance(first, 0.1, rules, MIDDLE).play;

    expect(first.velocity).toBeGreaterThan(0);
    expect(second.velocity).toBeGreaterThan(first.velocity);
    expect(second.gliderY - first.gliderY).toBeGreaterThan(first.gliderY - newPlay().gliderY);
  });

  it('sends the glider upward on a lift', () => {
    const start = newPlay();
    const liftped = advance(lift(start), 0.05, rules, MIDDLE).play;

    expect(liftped.velocity).toBeLessThan(0);
    expect(liftped.gliderY).toBeLessThan(start.gliderY);
  });

  it('caps how fast the glider can fall', () => {
    const falling = advance({ ...newPlay(), gliderY: 50, velocity: 900 }, 0.05, rules, MIDDLE).play;

    expect(falling.velocity).toBe(480);
  });

  it('moves about the same in many small steps as in one large step', () => {
    let small = lift(newPlay());
    for (let step = 0; step < 10; step++) small = advance(small, 0.01, rules, MIDDLE).play;
    const large = advance(lift(newPlay()), 0.1, rules, MIDDLE).play;

    expect(Math.abs(small.gliderY - large.gliderY)).toBeLessThan(10);
  });
});

describe('boundaries', () => {
  it('crashes on the ground and on the ceiling', () => {
    expect(hitsAnything({ ...newPlay(), gliderY: PLAY_HEIGHT - GLIDER_RADIUS })).toBe(true);
    expect(hitsAnything({ ...newPlay(), gliderY: GLIDER_RADIUS })).toBe(true);
    expect(hitsAnything({ ...newPlay(), gliderY: 200 })).toBe(false);
  });
});

describe('pillars', () => {
  it('does not crash when flying through the gap', () => {
    expect(hitsAnything(withPillars([openPillar(GLIDER_X - 10)], { gliderY: 220 }))).toBe(false);
  });

  it('crashes into the upper and lower pillar', () => {
    expect(hitsAnything(withPillars([openPillar(GLIDER_X - 10)], { gliderY: 150 }))).toBe(true);
    expect(hitsAnything(withPillars([openPillar(GLIDER_X - 10)], { gliderY: 290 }))).toBe(true);
  });

  it('ignores pillars that are still ahead or already behind', () => {
    expect(hitsAnything(withPillars([openPillar(GLIDER_X + 60)], { gliderY: 150 }))).toBe(false);
    expect(
      hitsAnything(withPillars([openPillar(GLIDER_X - PILLAR_WIDTH - 40)], { gliderY: 150 }))
    ).toBe(false);
  });

  it('places a new pillar at the edge once the spacing is reached and keeps the gap on the board', () => {
    const ready = { ...newPlay(), sinceSpawn: 169 };

    const low = advance(ready, 0.05, rules, () => 1).play;
    const high = advance(ready, 0.05, rules, () => 0).play;

    expect(low.pillars).toHaveLength(1);
    expect(low.pillars[0]?.x).toBeGreaterThan(FIELD_WIDTH - 10);
    expect(high.pillars[0]?.gapTop).toBe(50);
    expect((low.pillars[0]?.gapTop ?? 0) + (low.pillars[0]?.gapSize ?? 0)).toBe(PLAY_HEIGHT - 50);
  });

  it('removes pillars that left the screen', () => {
    const play = withPillars([openPillar(-PILLAR_WIDTH - 1)]);

    expect(advance(play, 0.016, rules, MIDDLE).play.pillars).toHaveLength(0);
  });

  it('scores each pillar once, when the glider has passed it', () => {
    const justAhead = withPillars([openPillar(GLIDER_X - GLIDER_RADIUS - PILLAR_WIDTH + 1)], {
      velocity: -100,
    });

    const first = advance(justAhead, 0.05, rules, MIDDLE).play;
    const second = advance(first, 0.05, rules, MIDDLE).play;

    expect(first.score).toBe(1);
    expect(second.score).toBe(1);
  });
});

describe('difficulty', () => {
  it('speeds up and narrows the gap with the score, up to a limit', () => {
    expect(pillarSpeed(rules, 5)).toBeGreaterThan(pillarSpeed(rules, 0));
    expect(gapSize(rules, 5)).toBeLessThan(gapSize(rules, 0));
    expect(pillarSpeed(rules, 1000)).toBe(rules.startSpeed + 60);
    expect(gapSize(rules, 1000)).toBe(rules.minimumGap);
  });

  it('is harder on higher levels', () => {
    expect(RULES.hard.startGap).toBeLessThan(RULES.easy.startGap);
    expect(RULES.hard.startSpeed).toBeGreaterThan(RULES.easy.startSpeed);
    expect(RULES.hard.goal).toBeGreaterThan(RULES.easy.goal);
  });

  it('always leaves a gap the glider can fit through', () => {
    for (const level of Object.values(RULES))
      expect(level.minimumGap).toBeGreaterThan(GLIDER_RADIUS * 6);
  });
});
