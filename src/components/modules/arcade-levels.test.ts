import { describe, expect, it } from 'vitest';

import { hasFiveLevels } from '@/libraries/constants/level-games';
import { type Level, LEVELS } from '@/types/game';

import { RULES as BALL_AND_BRICKS } from './ball-and-bricks/ball-and-bricks.logic';
import { RULES as BUSY_CROSSING } from './busy-crossing/busy-crossing.logic';
import { RULES as CATCH_IT } from './catch-it/catch-it.logic';
import { RULES as COLOR_GATES } from './color-gates/color-gates.logic';
import { catSpeed, RULES as CRUMB_CHASE, MOUSE_SPEED } from './crumb-chase/crumb-chase.logic';
import { RULES as DESERT_DASH } from './desert-dash/desert-dash.logic';
import {
  BOUNCE_SPEED,
  RULES as ENDLESS_JUMPER,
  GRAVITY,
} from './endless-jumper/endless-jumper.logic';
import { RULES as FALLING_COLORS } from './falling-colors/falling-colors.logic';
import { RULES as GAP_GLIDER } from './gap-glider/gap-glider.logic';
import { RULES as HELICOPTER } from './helicopter-escape/helicopter-escape.logic';
import { RULES as SAUCER_STORM } from './saucer-storm/saucer-storm.logic';
import { LEVELS as SNAKE_RUN } from './snake-run/snake-run.logic';
import { RULES as TAP_THE_TILES } from './tap-the-tiles/tap-the-tiles.logic';
import { RULES as TARGET_HUNTER } from './target-hunter/target-hunter.logic';

/** The rules of a game that get bigger as it gets harder, and the ones that get smaller. */
interface LadderCase {
  growing: readonly string[];
  rules: Readonly<Record<Level, object>>;
  shrinking: readonly string[];
}

const LADDERS = {
  'ball-and-bricks': {
    growing: ['speed'],
    rules: BALL_AND_BRICKS,
    shrinking: ['dropChance', 'paddleWidth'],
  },
  'busy-crossing': {
    growing: ['goal', 'riverChance', 'speedScale'],
    rules: BUSY_CROSSING,
    shrinking: ['roadGap'],
  },
  'catch-it': {
    growing: ['accelerationPerSecond', 'bombChance', 'goal', 'startSpeed'],
    rules: CATCH_IT,
    shrinking: ['maximumSpawnGap', 'minimumSpawnGap'],
  },
  'color-gates': { growing: ['goal', 'turnSpeed'], rules: COLOR_GATES, shrinking: [] },
  'crumb-chase': {
    growing: ['catCount', 'catSpeed', 'levels'],
    rules: CRUMB_CHASE,
    shrinking: ['frightenedSeconds'],
  },
  'desert-dash': { growing: ['goal', 'startSpeed'], rules: DESERT_DASH, shrinking: [] },
  'endless-jumper': {
    growing: ['crumblingChance', 'goal', 'maximumGapEnd', 'maximumGapStart', 'movingChance'],
    rules: ENDLESS_JUMPER,
    shrinking: ['platformWidth'],
  },
  'falling-colors': { growing: ['goal'], rules: FALLING_COLORS, shrinking: ['startInterval'] },
  'gap-glider': {
    growing: ['goal', 'startSpeed'],
    rules: GAP_GLIDER,
    shrinking: ['minimumGap', 'startGap'],
  },
  'helicopter-escape': {
    growing: ['goal', 'startSpeed'],
    rules: HELICOPTER,
    shrinking: ['minimumGap', 'startGap'],
  },
  'saucer-storm': {
    growing: ['columns', 'rows', 'speed', 'waves'],
    rules: SAUCER_STORM,
    shrinking: ['dropChance', 'fireInterval'],
  },
  'snake-run': { growing: ['apples'], rules: SNAKE_RUN, shrinking: ['stepMs'] },
  'tap-the-tiles': { growing: ['goal', 'startSpeed'], rules: TAP_THE_TILES, shrinking: [] },
  'target-hunter': {
    growing: ['goal'],
    rules: TARGET_HUNTER,
    shrinking: ['duration', 'lifetime', 'spawnInterval'],
  },
} as const satisfies Record<string, LadderCase>;

const valuesOf = (rules: LadderCase['rules'], key: string) =>
  LEVELS.map((level) => (rules[level] as Record<string, number>)[key] ?? Number.NaN);

const isNeverFalling = (values: readonly number[]) =>
  values.every((value, index) => index === 0 || value >= (values[index - 1] ?? Infinity));

describe.each(Object.entries(LADDERS))('the five levels of %s', (slug, ladder: LadderCase) => {
  it('are offered', () => {
    expect(hasFiveLevels(slug as keyof typeof LADDERS)).toBe(true);
  });

  it('get harder step by step', () => {
    for (const key of ladder.growing) {
      const values = valuesOf(ladder.rules, key);
      expect(isNeverFalling(values), `${key}: ${values.join(' ')}`).toBe(true);
    }

    for (const key of ladder.shrinking) {
      const values = valuesOf(ladder.rules, key);
      expect(isNeverFalling([...values].reverse()), `${key}: ${values.join(' ')}`).toBe(true);
    }
  });

  it('differ from each other', () => {
    const rules = LEVELS.map((level) => JSON.stringify(ladder.rules[level]));
    expect(new Set(rules).size).toBe(LEVELS.length);
  });
});

describe('the hardest level stays winnable', () => {
  it('keeps every gap in Endless Jumper within reach of a bounce', () => {
    const bounceHeight = BOUNCE_SPEED ** 2 / (2 * GRAVITY);
    expect(ENDLESS_JUMPER.veryHard.maximumGapEnd).toBeLessThan(bounceHeight);
  });

  it('keeps Crumb Chase faster than the cats on the last level', () => {
    const rules = CRUMB_CHASE.veryHard;
    expect(catSpeed(rules, rules.levels, 'chase')).toBeLessThan(MOUSE_SPEED);
  });
});
