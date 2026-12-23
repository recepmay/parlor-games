import { describe, expect, it } from 'vitest';

import { RULES as BRICK_BREAKER } from '@/components/modules/brick-breaker/brick-breaker.logic';
import { RULES as CATCH_IT } from '@/components/modules/catch-it/catch-it.logic';
import { RULES as COLOR_SWITCH } from '@/components/modules/color-switch/color-switch.logic';
import { RULES as CROSS_THE_ROAD } from '@/components/modules/cross-the-road/cross-the-road.logic';
import { RULES as DINO_RUNNER } from '@/components/modules/dino-runner/dino-runner.logic';
import {
  BOUNCE_SPEED,
  RULES as ENDLESS_JUMPER,
  GRAVITY,
} from '@/components/modules/endless-jumper/endless-jumper.logic';
import { RULES as FALLING_COLORS } from '@/components/modules/falling-colors/falling-colors.logic';
import { RULES as FLAPPY_BIRD } from '@/components/modules/flappy-bird/flappy-bird.logic';
import { RULES as HELICOPTER } from '@/components/modules/helicopter-escape/helicopter-escape.logic';
import {
  ghostSpeed,
  RULES as PAC_MAN,
  PACMAN_SPEED,
} from '@/components/modules/pac-man/pac-man.logic';
import { RULES as PIANO_TILES } from '@/components/modules/piano-tiles/piano-tiles.logic';
import { LEVELS as SNAKE_RUN } from '@/components/modules/snake-run/snake-run.logic';
import { RULES as SPACE_INVADERS } from '@/components/modules/space-invaders/space-invaders.logic';
import { RULES as TARGET_HUNTER } from '@/components/modules/target-hunter/target-hunter.logic';
import { type Level, LEVELS } from '@/types/game';

import { hasFiveLevels } from './level-games';

/** The rules of a game that get bigger as it gets harder, and the ones that get smaller. */
interface LadderCase {
  growing: readonly string[];
  rules: Readonly<Record<Level, object>>;
  shrinking: readonly string[];
}

const LADDERS = {
  'brick-breaker': {
    growing: ['speed'],
    rules: BRICK_BREAKER,
    shrinking: ['dropChance', 'paddleWidth'],
  },
  'catch-it': {
    growing: ['accelerationPerSecond', 'bombChance', 'goal', 'startSpeed'],
    rules: CATCH_IT,
    shrinking: ['maximumSpawnGap', 'minimumSpawnGap'],
  },
  'color-switch': { growing: ['goal', 'turnSpeed'], rules: COLOR_SWITCH, shrinking: [] },
  'cross-the-road': {
    growing: ['goal', 'riverChance', 'speedScale'],
    rules: CROSS_THE_ROAD,
    shrinking: ['roadGap'],
  },
  'dino-runner': { growing: ['goal', 'startSpeed'], rules: DINO_RUNNER, shrinking: [] },
  'endless-jumper': {
    growing: ['crumblingChance', 'goal', 'maximumGapEnd', 'maximumGapStart', 'movingChance'],
    rules: ENDLESS_JUMPER,
    shrinking: ['platformWidth'],
  },
  'falling-colors': { growing: ['goal'], rules: FALLING_COLORS, shrinking: ['startInterval'] },
  'flappy-bird': {
    growing: ['goal', 'startSpeed'],
    rules: FLAPPY_BIRD,
    shrinking: ['minimumGap', 'startGap'],
  },
  'helicopter-escape': {
    growing: ['goal', 'startSpeed'],
    rules: HELICOPTER,
    shrinking: ['minimumGap', 'startGap'],
  },
  'pac-man': {
    growing: ['ghostCount', 'ghostSpeed', 'levels'],
    rules: PAC_MAN,
    shrinking: ['frightenedSeconds'],
  },
  'piano-tiles': { growing: ['goal', 'startSpeed'], rules: PIANO_TILES, shrinking: [] },
  'snake-run': { growing: ['apples'], rules: SNAKE_RUN, shrinking: ['stepMs'] },
  'space-invaders': {
    growing: ['columns', 'rows', 'speed', 'waves'],
    rules: SPACE_INVADERS,
    shrinking: ['dropChance', 'fireInterval'],
  },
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

  it('keeps Pac-Man faster than the ghosts on the last level', () => {
    const rules = PAC_MAN.veryHard;
    expect(ghostSpeed(rules, rules.levels, 'chase')).toBeLessThan(PACMAN_SPEED);
  });
});
