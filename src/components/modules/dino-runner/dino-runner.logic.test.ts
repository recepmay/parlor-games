import { describe, expect, it } from 'vitest';

import {
  advance,
  availableKinds,
  createObstacle,
  DINO_X,
  hitsObstacle,
  isGrounded,
  jump,
  newPlay,
  type Play,
  RULES,
  runSpeed,
  scoreOf,
  setDucking,
} from './dino-runner.logic';

const rules = RULES.medium;
const LOW = () => 0;

const withObstacle = (
  kind: Parameters<typeof createObstacle>[0],
  x: number,
  overrides: Partial<Play> = {}
): Play => ({
  ...newPlay(),
  nextSpawn: 9999,
  obstacles: [createObstacle(kind, x)],
  ...overrides,
});

describe('jumping', () => {
  it('leaves the ground and comes back down', () => {
    let play = jump(newPlay());
    const heights: number[] = [];
    for (let frame = 0; frame < 80; frame++) {
      play = advance(play, 0.016, rules, LOW).play;
      heights.push(play.height);
    }

    expect(Math.max(...heights)).toBeGreaterThan(60);
    expect(isGrounded(play)).toBe(true);
    expect(play.height).toBe(0);
  });

  it('ignores a jump in mid-air', () => {
    const rising = advance(jump(newPlay()), 0.1, rules, LOW).play;

    expect(jump(rising)).toBe(rising);
  });

  it('only ducks on the ground', () => {
    expect(setDucking(newPlay(), true).ducking).toBe(true);
    expect(setDucking(advance(jump(newPlay()), 0.1, rules, LOW).play, true).ducking).toBe(false);
    expect(setDucking(setDucking(newPlay(), true), false).ducking).toBe(false);
  });
});

describe('obstacles', () => {
  it('crashes into a cactus on the ground and clears it with a jump', () => {
    expect(hitsObstacle(withObstacle('cactus-large', DINO_X))).toBe(true);
    expect(hitsObstacle(withObstacle('cactus-large', DINO_X, { height: 70 }))).toBe(false);
  });

  it('is not hit by an obstacle that is far ahead or already behind', () => {
    expect(hitsObstacle(withObstacle('cactus-small', DINO_X + 100))).toBe(false);
    expect(hitsObstacle(withObstacle('cactus-small', DINO_X - 80))).toBe(false);
  });

  it('must duck under a high bird and jump over a low one', () => {
    const high = withObstacle('bird-high', DINO_X);
    const low = withObstacle('bird-low', DINO_X);

    expect(hitsObstacle(high)).toBe(true);
    expect(hitsObstacle({ ...high, ducking: true })).toBe(false);
    expect(hitsObstacle({ ...low, ducking: true })).toBe(true);
    expect(hitsObstacle({ ...low, height: 50 })).toBe(false);
  });

  it('reports a crash from advance and no crash when clear', () => {
    expect(advance(withObstacle('cactus-large', DINO_X + 3), 0.016, rules, LOW).crashed).toBe(true);
    expect(advance(withObstacle('cactus-large', 300), 0.016, rules, LOW).crashed).toBe(false);
  });

  it('adds the first obstacle only after the run-up and removes ones that left the screen', () => {
    expect(advance(newPlay(), 0.016, rules, LOW).play.obstacles).toHaveLength(0);

    const spawning = advance({ ...newPlay(), nextSpawn: 2 }, 0.1, rules, LOW).play;
    expect(spawning.obstacles).toHaveLength(1);
    expect(spawning.obstacles[0]?.x).toBeGreaterThan(470);

    const gone = advance(withObstacle('cactus-small', -30), 0.016, rules, LOW).play;
    expect(gone.obstacles).toHaveLength(0);
  });

  it('introduces birds only after some distance', () => {
    expect(availableKinds(0)).not.toContain('bird-high');
    expect(availableKinds(500)).toEqual(
      expect.arrayContaining(['bird-high', 'bird-low', 'cactus-group'])
    );
  });

  it('leaves more room between obstacles as the speed rises', () => {
    const slow = advance({ ...newPlay(), nextSpawn: 1 }, 0.016, rules, () => 0.5).play;
    const fast = advance(
      { ...newPlay(), distance: 3000, nextSpawn: 1 },
      0.016,
      rules,
      () => 0.5
    ).play;

    expect(fast.nextSpawn).toBeGreaterThan(slow.nextSpawn);
  });
});

describe('score and speed', () => {
  it('scores by distance and speeds up to a limit', () => {
    const later = { ...newPlay(), distance: 5000 };

    expect(scoreOf(later)).toBe(500);
    expect(runSpeed(rules, 500)).toBeGreaterThan(runSpeed(rules, 0));
    expect(runSpeed(rules, 999999)).toBe(rules.startSpeed + 220);
  });

  it('counts the distance covered in each step', () => {
    const play = advance(newPlay(), 1, rules, LOW).play;

    expect(play.distance).toBeCloseTo(rules.startSpeed, 0);
  });

  it('asks more of the player on higher levels', () => {
    expect(RULES.hard.goal).toBeGreaterThan(RULES.easy.goal);
    expect(RULES.hard.startSpeed).toBeGreaterThan(RULES.easy.startSpeed);
  });
});
