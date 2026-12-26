import { describe, expect, it } from 'vitest';

import {
  advance,
  BOUNCE_SPEED,
  climbedPixels,
  difficultyAt,
  type Direction,
  feetOf,
  FIELD_HEIGHT,
  FIELD_WIDTH,
  GRAVITY,
  maximumGapAt,
  newPlay,
  PIXELS_PER_POINT,
  type Platform,
  type Play,
  PLAYER,
  RULES,
} from './endless-jumper.logic';

const SEED = 99;
const rules = RULES.medium;
const FRAME = 1 / 60;

/** The highest a bounce lifts the player, from the speed and the gravity. */
const BOUNCE_HEIGHT = (BOUNCE_SPEED * BOUNCE_SPEED) / (2 * GRAVITY);

const run = (play: Play, frames: number, direction: Direction = 0, gameRules = rules) => {
  let current = play;
  let bounces = 0;
  let isOver = false;

  for (let frame = 0; frame < frames && !isOver; frame++) {
    const step = advance(current, FRAME, gameRules, direction);
    current = step.play;
    if (step.bounced) bounces += 1;
    isOver = step.isOver;
  }

  return { bounces, isOver, play: current };
};

const onlyPlatform = (play: Play, platform: Partial<Platform>): Play => ({
  ...play,
  platforms: [{ direction: 1, id: 500, kind: 'still', width: 80, x: 110, y: 300, ...platform }],
  topPlatformY: -100000,
});

describe('a new game', () => {
  it('starts on a wide ground platform, bouncing up', () => {
    const play = newPlay(SEED, rules);

    expect(play.platforms[0]?.width).toBe(FIELD_WIDTH);
    expect(play.velocityY).toBeLessThan(0);
    expect(play.height).toBe(0);
  });

  it('fills the screen and a margin above it with platforms', () => {
    const play = newPlay(SEED, rules);
    const highest = Math.min(...play.platforms.map((platform) => platform.y));

    expect(highest).toBeLessThan(play.cameraY);
  });

  it('is deterministic for a seed', () => {
    expect(newPlay(SEED, rules)).toEqual(newPlay(SEED, rules));
    expect(newPlay(SEED, rules).platforms).not.toEqual(newPlay(SEED + 1, rules).platforms);
  });

  it('never leaves a gap that a bounce cannot reach', () => {
    for (const gameRules of Object.values(RULES)) {
      const play = newPlay(SEED, gameRules);

      const heights = play.platforms
        .map((platform) => platform.y)
        .sort((first, second) => second - first);

      for (let index = 1; index < heights.length; index++) {
        expect((heights[index - 1] as number) - (heights[index] as number)).toBeLessThan(
          BOUNCE_HEIGHT
        );
      }

      expect(gameRules.maximumGapEnd).toBeLessThan(BOUNCE_HEIGHT);
    }
  });
});

describe('gravity and bouncing', () => {
  it('slows the player on the way up and brings them down again', () => {
    const play = onlyPlatform(newPlay(SEED, rules), { y: 5000 });
    const afterOne = advance({ ...play, velocityY: -BOUNCE_SPEED }, FRAME, rules, 0).play;

    expect(afterOne.velocityY).toBeGreaterThan(-BOUNCE_SPEED);
    expect(afterOne.playerY).toBeLessThan(play.playerY);
  });

  it('bounces on a platform when falling onto it', () => {
    const base = newPlay(SEED, rules);
    const play = onlyPlatform({ ...base, playerX: 150, playerY: 270, velocityY: 300 }, { y: 300 });
    const { bounces, play: after } = run(play, 20);

    expect(bounces).toBeGreaterThanOrEqual(1);
    expect(after.velocityY).toBeLessThan(0);
  });

  it('lifts the player about as high as the bounce height says', () => {
    const base = newPlay(SEED, rules);

    const floor = onlyPlatform(
      { ...base, playerX: 150, playerY: 300 - PLAYER.height / 2, velocityY: 0 },
      { y: 300 }
    );

    const start = feetOf(floor);
    let current = floor;
    let highestFeet = start;

    for (let frame = 0; frame < 200; frame++) {
      current = advance(current, FRAME, rules, 0).play;
      highestFeet = Math.min(highestFeet, feetOf(current));
    }

    expect(start - highestFeet).toBeGreaterThan(BOUNCE_HEIGHT * 0.9);
    expect(start - highestFeet).toBeLessThan(BOUNCE_HEIGHT * 1.1 + 10);
  });

  it('passes up through a platform from below', () => {
    const base = newPlay(SEED, rules);

    const play = onlyPlatform(
      { ...base, playerX: 150, playerY: 340, velocityY: -BOUNCE_SPEED },
      { y: 300 }
    );

    const step = advance(play, FRAME, rules, 0);

    expect(step.bounced).toBe(false);
    expect(step.play.velocityY).toBeGreaterThan(-BOUNCE_SPEED);
  });

  it('misses a platform that is beside the player', () => {
    const base = newPlay(SEED, rules);

    const play = onlyPlatform(
      { ...base, playerX: 20, playerY: 270, velocityY: 300 },
      { x: 200, y: 300 }
    );

    expect(run(play, 10).bounces).toBe(0);
  });

  it('does not fall through a platform at a high falling speed', () => {
    const base = newPlay(SEED, rules);
    const play = onlyPlatform({ ...base, playerX: 150, playerY: 200, velocityY: 1500 }, { y: 300 });
    const step = advance(play, 0.1, rules, 0);

    expect(step.bounced).toBe(true);
  });
});

describe('moving sideways', () => {
  it('moves with the held direction', () => {
    const play = onlyPlatform(newPlay(SEED, rules), { y: 9000 });

    expect(advance(play, 0.1, rules, 1).play.playerX).toBeGreaterThan(play.playerX);
    expect(advance(play, 0.1, rules, -1).play.playerX).toBeLessThan(play.playerX);
    expect(advance(play, 0.1, rules, 0).play.playerX).toBe(play.playerX);
  });

  it('comes in on the other side after leaving one side', () => {
    const play = { ...onlyPlatform(newPlay(SEED, rules), { y: 9000 }), playerX: 2 };
    const left = advance(play, 0.1, rules, -1).play;
    const rightEdge = advance({ ...play, playerX: FIELD_WIDTH - 2 }, 0.1, rules, 1).play;

    expect(left.playerX).toBeGreaterThan(FIELD_WIDTH / 2);
    expect(rightEdge.playerX).toBeLessThan(FIELD_WIDTH / 2);
  });
});

describe('platform types', () => {
  it('breaks a crumbling platform after it was used, and the player still bounces', () => {
    const base = newPlay(SEED, rules);

    const play = onlyPlatform(
      { ...base, playerX: 150, playerY: 270, velocityY: 300 },
      { kind: 'crumbling', y: 300 }
    );

    const step = advance({ ...play, velocityY: 600 }, 0.1, rules, 0);

    expect(step.bounced).toBe(true);
    expect(step.play.platforms.some((platform) => platform.id === 500)).toBe(false);
  });

  it('keeps a still platform after it was used', () => {
    const base = newPlay(SEED, rules);
    const play = onlyPlatform({ ...base, playerX: 150, playerY: 270, velocityY: 600 }, { y: 300 });

    expect(
      advance(play, 0.1, rules, 0).play.platforms.some((platform) => platform.id === 500)
    ).toBe(true);
  });

  it('moves a moving platform sideways and turns it at the walls', () => {
    const base = newPlay(SEED, rules);
    let play = onlyPlatform(
      { ...base, playerY: -50000 },
      { kind: 'moving', width: 80, x: 100, y: -50100 }
    );
    const startX = play.platforms[0]?.x as number;
    play = advance(play, 0.5, rules, 0).play;
    const moved = play.platforms.find((platform) => platform.id === 500) as Platform;
    expect(moved.x).toBeGreaterThan(startX);

    for (let frame = 0; frame < 600; frame++) {
      play = advance(play, FRAME, rules, 0).play;
      const platform = play.platforms.find((candidate) => candidate.id === 500);

      if (platform) {
        expect(platform.x).toBeGreaterThanOrEqual(0);
        expect(platform.x).toBeLessThanOrEqual(FIELD_WIDTH - platform.width);
      }
    }
  });

  it('only makes harder platforms higher up, and more of them on harder levels', () => {
    expect(difficultyAt(0)).toBe(0);
    expect(difficultyAt(1e9)).toBe(1);
    expect(maximumGapAt(rules, 3000)).toBeGreaterThan(maximumGapAt(rules, 0));
    expect(RULES.hard.movingChance).toBeGreaterThan(RULES.easy.movingChance);

    const countOf = (kind: string, gameRules = rules) => {
      let play = newPlay(SEED, gameRules);
      play = { ...play, cameraY: -20000, topPlatformY: -15000 };
      play = advance({ ...play, playerY: -20000 }, FRAME, gameRules, 0).play;

      return play.platforms.filter((platform) => platform.kind === kind).length;
    };

    const lowPlay = newPlay(SEED, rules);
    expect(lowPlay.platforms.filter((platform) => platform.kind !== 'still').length).toBeLessThan(
      lowPlay.platforms.length
    );
    expect(countOf('moving') + countOf('crumbling')).toBeGreaterThan(0);
  });
});

describe('score and the camera', () => {
  it('scores the greatest height reached, and never lowers it', () => {
    const base = newPlay(SEED, rules);
    const climbing = { ...onlyPlatform(base, { y: 100000 }), velocityY: -BOUNCE_SPEED };
    const risen = run(climbing, 20).play;

    expect(risen.height).toBe(Math.floor(climbedPixels(risen.playerY) / PIXELS_PER_POINT));
    expect(risen.height).toBeGreaterThan(0);
    const fallen = run({ ...risen, velocityY: 800 }, 5).play;
    expect(fallen.height).toBe(risen.height);
  });

  it('scrolls the camera up with the player and never back down', () => {
    const base = onlyPlatform(newPlay(SEED, rules), { y: 100000 });
    const high = run({ ...base, velocityY: -BOUNCE_SPEED * 3 }, 40).play;
    const afterFall = run({ ...high, velocityY: 500 }, 10).play;

    expect(high.cameraY).toBeLessThan(base.cameraY);
    expect(afterFall.cameraY).toBe(high.cameraY);
  });

  it('removes platforms that have scrolled below the screen', () => {
    const base = newPlay(SEED, rules);

    const climbed = run(
      { ...onlyPlatform(base, { y: 100000 }), velocityY: -BOUNCE_SPEED * 3 },
      60
    ).play;

    expect(
      climbed.platforms.every((platform) => platform.y < climbed.cameraY + FIELD_HEIGHT + 100)
    ).toBe(true);
  });
});

describe('ending', () => {
  it('ends when the player falls below the screen', () => {
    const play = onlyPlatform(newPlay(SEED, rules), { y: 100000 });
    const { isOver } = run(play, 600);

    expect(isOver).toBe(true);
  });

  it('does not end while the player keeps bouncing on the platforms', () => {
    const play = newPlay(SEED, rules);

    expect(run(play, 300).isOver).toBe(false);
  });

  it('asks for more height on harder levels', () => {
    expect(RULES.easy.goal).toBeLessThan(RULES.medium.goal);
    expect(RULES.medium.goal).toBeLessThan(RULES.hard.goal);
  });
});
