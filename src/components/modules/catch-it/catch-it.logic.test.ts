import { describe, expect, it } from 'vitest';

import {
  advance,
  BASKET,
  BOMB_SCORE_PENALTY,
  fallSpeed,
  FIELD_HEIGHT,
  FIELD_WIDTH,
  type Item,
  ITEM_RADIUS,
  moveBasketTo,
  newPlay,
  type Play,
  POINTS,
  RULES,
  spawnGap,
  STARTING_LIVES,
} from './catch-it.logic';

const SEED = 31;
const rules = RULES.medium;
const quiet = (play: Play): Play => ({ ...play, spawnTimer: 100 });

const withItem = (play: Play, item: Partial<Item>): Play => ({
  ...quiet(play),
  items: [{ id: 99, kind: 'apple', x: play.basketX, y: BASKET.y - 40, ...item }],
});

/** Time for an item to fall from where it is to the top of the basket, rounded up. */
const FALL_SECONDS = 0.5;

describe('the basket', () => {
  it('starts in the middle and stays inside the field', () => {
    const play = newPlay(SEED);
    expect(play.basketX).toBe(FIELD_WIDTH / 2);
    expect(moveBasketTo(play, -50).basketX).toBe(BASKET.width / 2);
    expect(moveBasketTo(play, 5000).basketX).toBe(FIELD_WIDTH - BASKET.width / 2);
  });

  it('moves with the held direction at a steady speed', () => {
    const play = quiet(newPlay(SEED));
    const right = advance(play, 0.1, rules, 1).play;
    const left = advance(play, 0.1, rules, -1).play;
    const still = advance(play, 0.1, rules, 0).play;

    expect(right.basketX).toBeGreaterThan(play.basketX);
    expect(left.basketX).toBeLessThan(play.basketX);
    expect(still.basketX).toBe(play.basketX);
    expect(right.basketX - play.basketX).toBeCloseTo(play.basketX - left.basketX);
  });
});

describe('catching', () => {
  it('scores an apple and a star and removes them', () => {
    const base = newPlay(SEED);
    const apple = advance(withItem(base, { kind: 'apple' }), FALL_SECONDS, rules, 0);
    const star = advance(withItem(base, { kind: 'star' }), FALL_SECONDS, rules, 0);

    expect(apple.caught).toEqual(['apple']);
    expect(apple.play.score).toBe(POINTS.apple);
    expect(apple.play.items).toHaveLength(0);
    expect(star.play.score).toBe(POINTS.star);
  });

  it('costs a life and points for a bomb, but never takes the score below zero', () => {
    const base = newPlay(SEED);
    const scored = { ...withItem(base, { kind: 'bomb' }), score: 5 };
    const hit = advance(scored, FALL_SECONDS, rules, 0);
    const empty = advance(withItem(base, { kind: 'bomb' }), FALL_SECONDS, rules, 0);

    expect(hit.caught).toEqual(['bomb']);
    expect(hit.play.lives).toBe(STARTING_LIVES - 1);
    expect(hit.play.score).toBe(5 - BOMB_SCORE_PENALTY);
    expect(empty.play.score).toBe(0);
  });

  it('lets an object past when the basket is somewhere else', () => {
    const base = moveBasketTo(newPlay(SEED), 40);
    const step = advance(withItem(base, { x: 260 }), 2, rules, 0);

    expect(step.caught).toEqual([]);
    expect(step.play.score).toBe(0);
    expect(step.play.lives).toBe(STARTING_LIVES);
    expect(step.play.items).toHaveLength(0);
  });

  it('does not penalise missing a good object', () => {
    const base = moveBasketTo(newPlay(SEED), 40);
    const step = advance(withItem(base, { kind: 'apple', x: 260 }), 2, rules, 0);

    expect(step.play.lives).toBe(STARTING_LIVES);
  });

  it('ends the game when the last life is gone', () => {
    const play = { ...withItem(newPlay(SEED), { kind: 'bomb' }), lives: 1 };

    expect(advance(play, FALL_SECONDS, rules, 0).isOver).toBe(true);
    expect(advance(quiet(newPlay(SEED)), 0.1, rules, 0).isOver).toBe(false);
  });
});

describe('spawning', () => {
  it('drops objects from above the field, inside its edges', () => {
    let play = newPlay(SEED);
    for (let frame = 0; frame < 120; frame++) play = advance(play, 1 / 60, rules, 0).play;

    expect(play.items.length).toBeGreaterThan(0);

    for (const item of play.items) {
      expect(item.x).toBeGreaterThanOrEqual(ITEM_RADIUS);
      expect(item.x).toBeLessThanOrEqual(FIELD_WIDTH - ITEM_RADIUS);
    }
  });

  it('is deterministic for a seed', () => {
    const run = (seed: number) => {
      let play = newPlay(seed);
      for (let frame = 0; frame < 300; frame++) play = advance(play, 1 / 60, rules, 0).play;

      return play.items.map((item) => [item.kind, Math.round(item.x)]);
    };

    expect(run(SEED)).toEqual(run(SEED));
    expect(run(SEED)).not.toEqual(run(SEED + 1));
  });

  it('gives bombs more often on harder levels', () => {
    const countBombs = (difficulty: 'easy' | 'hard') => {
      let play = newPlay(SEED);
      let bombs = 0;
      const seen = new Set<number>();

      for (let frame = 0; frame < 6000; frame++) {
        play = { ...advance(play, 1 / 60, RULES[difficulty], 0).play, lives: 3 };

        for (const item of play.items) {
          if (item.kind === 'bomb' && !seen.has(item.id)) {
            seen.add(item.id);
            bombs += 1;
          }
        }
      }

      return bombs;
    };

    expect(countBombs('hard')).toBeGreaterThan(countBombs('easy'));
  });
});

describe('difficulty progression', () => {
  it('makes objects fall faster over time, up to a cap', () => {
    expect(fallSpeed(rules, 30)).toBeGreaterThan(fallSpeed(rules, 0));
    expect(fallSpeed(rules, 100000)).toBe(rules.startSpeed * 2.4);
  });

  it('shortens the time between objects, down to a minimum', () => {
    expect(spawnGap(rules, 30)).toBeLessThan(spawnGap(rules, 0));
    expect(spawnGap(rules, 100000)).toBe(rules.minimumSpawnGap);
  });

  it('asks for a higher score on harder levels', () => {
    expect(RULES.easy.goal).toBeLessThan(RULES.medium.goal);
    expect(RULES.medium.goal).toBeLessThan(RULES.hard.goal);
  });

  it('keeps objects inside a valid field height', () => {
    expect(BASKET.y + BASKET.height).toBeLessThanOrEqual(FIELD_HEIGHT);
  });
});
