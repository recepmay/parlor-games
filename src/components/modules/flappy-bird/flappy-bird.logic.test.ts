import { describe, expect, it } from 'vitest';

import {
  advance,
  BIRD_RADIUS,
  BIRD_X,
  FIELD_HEIGHT,
  FIELD_WIDTH,
  flap,
  gapSize,
  GROUND_HEIGHT,
  hitsAnything,
  newPlay,
  type Pipe,
  PIPE_WIDTH,
  pipeSpeed,
  type Play,
  RULES,
} from './flappy-bird.logic';

const rules = RULES.medium;
const MIDDLE = () => 0.5;
const PLAY_HEIGHT = FIELD_HEIGHT - GROUND_HEIGHT;
const openPipe = (x: number): Pipe => ({ gapSize: 140, gapTop: 150, scored: false, x });

const withPipes = (pipes: Pipe[], overrides: Partial<Play> = {}): Play => ({
  ...newPlay(),
  birdY: 220,
  pipes,
  ...overrides,
});

describe('gravity and flapping', () => {
  it('pulls the bird down faster and faster', () => {
    const first = advance(newPlay(), 0.1, rules, MIDDLE).play;
    const second = advance(first, 0.1, rules, MIDDLE).play;

    expect(first.velocity).toBeGreaterThan(0);
    expect(second.velocity).toBeGreaterThan(first.velocity);
    expect(second.birdY - first.birdY).toBeGreaterThan(first.birdY - newPlay().birdY);
  });

  it('sends the bird upward on a flap', () => {
    const start = newPlay();
    const flapped = advance(flap(start), 0.05, rules, MIDDLE).play;

    expect(flapped.velocity).toBeLessThan(0);
    expect(flapped.birdY).toBeLessThan(start.birdY);
  });

  it('caps how fast the bird can fall', () => {
    const falling = advance({ ...newPlay(), birdY: 50, velocity: 900 }, 0.05, rules, MIDDLE).play;

    expect(falling.velocity).toBe(480);
  });

  it('moves about the same in many small steps as in one large step', () => {
    let small = flap(newPlay());
    for (let step = 0; step < 10; step++) small = advance(small, 0.01, rules, MIDDLE).play;
    const large = advance(flap(newPlay()), 0.1, rules, MIDDLE).play;

    expect(Math.abs(small.birdY - large.birdY)).toBeLessThan(10);
  });
});

describe('boundaries', () => {
  it('crashes on the ground and on the ceiling', () => {
    expect(hitsAnything({ ...newPlay(), birdY: PLAY_HEIGHT - BIRD_RADIUS })).toBe(true);
    expect(hitsAnything({ ...newPlay(), birdY: BIRD_RADIUS })).toBe(true);
    expect(hitsAnything({ ...newPlay(), birdY: 200 })).toBe(false);
  });
});

describe('pipes', () => {
  it('does not crash when flying through the gap', () => {
    expect(hitsAnything(withPipes([openPipe(BIRD_X - 10)], { birdY: 220 }))).toBe(false);
  });

  it('crashes into the upper and lower pipe', () => {
    expect(hitsAnything(withPipes([openPipe(BIRD_X - 10)], { birdY: 150 }))).toBe(true);
    expect(hitsAnything(withPipes([openPipe(BIRD_X - 10)], { birdY: 290 }))).toBe(true);
  });

  it('ignores pipes that are still ahead or already behind', () => {
    expect(hitsAnything(withPipes([openPipe(BIRD_X + 60)], { birdY: 150 }))).toBe(false);
    expect(hitsAnything(withPipes([openPipe(BIRD_X - PIPE_WIDTH - 40)], { birdY: 150 }))).toBe(
      false
    );
  });

  it('places a new pipe at the edge once the spacing is reached and keeps the gap on the board', () => {
    const ready = { ...newPlay(), sinceSpawn: 169 };

    const low = advance(ready, 0.05, rules, () => 1).play;
    const high = advance(ready, 0.05, rules, () => 0).play;

    expect(low.pipes).toHaveLength(1);
    expect(low.pipes[0]?.x).toBeGreaterThan(FIELD_WIDTH - 10);
    expect(high.pipes[0]?.gapTop).toBe(50);
    expect((low.pipes[0]?.gapTop ?? 0) + (low.pipes[0]?.gapSize ?? 0)).toBe(PLAY_HEIGHT - 50);
  });

  it('removes pipes that left the screen', () => {
    const play = withPipes([openPipe(-PIPE_WIDTH - 1)]);

    expect(advance(play, 0.016, rules, MIDDLE).play.pipes).toHaveLength(0);
  });

  it('scores each pipe once, when the bird has passed it', () => {
    const justAhead = withPipes([openPipe(BIRD_X - BIRD_RADIUS - PIPE_WIDTH + 1)], {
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
    expect(pipeSpeed(rules, 5)).toBeGreaterThan(pipeSpeed(rules, 0));
    expect(gapSize(rules, 5)).toBeLessThan(gapSize(rules, 0));
    expect(pipeSpeed(rules, 1000)).toBe(rules.startSpeed + 60);
    expect(gapSize(rules, 1000)).toBe(rules.minimumGap);
  });

  it('is harder on higher levels', () => {
    expect(RULES.hard.startGap).toBeLessThan(RULES.easy.startGap);
    expect(RULES.hard.startSpeed).toBeGreaterThan(RULES.easy.startSpeed);
    expect(RULES.hard.goal).toBeGreaterThan(RULES.easy.goal);
  });

  it('always leaves a gap the bird can fit through', () => {
    for (const level of Object.values(RULES))
      expect(level.minimumGap).toBeGreaterThan(BIRD_RADIUS * 6);
  });
});
