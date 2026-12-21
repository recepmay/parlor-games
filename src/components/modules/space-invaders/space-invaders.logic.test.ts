import { describe, expect, it } from 'vitest';

import {
  advance,
  type Bullet,
  CELL,
  dropChanceFor,
  FIELD_WIDTH,
  fire,
  formationSpeed,
  INVADER,
  invaderAt,
  invaderCount,
  moveShipTo,
  newWave,
  noPowers,
  type Play,
  pointsFor,
  POWER_KINDS,
  POWER_SECONDS,
  RULES,
  type Rules,
  SHIP,
  STARTING_LIVES,
  unlockedPowers,
} from './space-invaders.logic';

const rules = RULES.easy;
const MIDDLE = () => 0.5;
const fresh = () => newWave(rules, 1);
const ALWAYS_DROP = () => 0;
const straightShot = (x: number, y: number): Bullet => ({
  isExplosive: false,
  velocityX: 0,
  velocityY: -430,
  x,
  y,
});

/** A wave with only the listed invaders still alive. */
const withAlive = (indexes: number[], overrides: Partial<Play> = {}): Play => ({
  ...fresh(),
  alive: fresh().alive.map((_, index) => indexes.includes(index)),
  ...overrides,
});

describe('the ship', () => {
  it('moves sideways while a key is held and stays on the field', () => {
    const moved = advance(fresh(), 0.1, rules, 1, MIDDLE).play;
    expect(moved.shipX).toBeGreaterThan(fresh().shipX);

    expect(moveShipTo(fresh(), -50).shipX).toBe(SHIP.width / 2);
    expect(moveShipTo(fresh(), 9999).shipX).toBe(FIELD_WIDTH - SHIP.width / 2);
  });

  it('fires one shot at a time and waits to reload', () => {
    const shot = fire(fresh());
    expect(shot.bullets).toEqual([straightShot(shot.shipX, SHIP.y)]);

    expect(fire(shot)).toBe(shot);
    const flown = advance({ ...shot, bullets: [] }, 0.01, rules, 0, MIDDLE).play;
    expect(fire(flown).bullets).toHaveLength(0);
    const reloaded = advance(flown, 0.5, rules, 0, MIDDLE).play;
    expect(fire(reloaded).bullets).toHaveLength(1);
  });

  it('flies the shot upward and removes it at the top', () => {
    const shot = fire(fresh());
    const later = advance(shot, 0.1, rules, 0, MIDDLE).play;
    expect(later.bullets[0]?.y).toBeLessThan(SHIP.y);

    const gone = advance({ ...shot, bullets: [straightShot(10, 3)] }, 0.1, rules, 0, MIDDLE).play;
    expect(gone.bullets).toHaveLength(0);
  });
});

describe('hitting invaders', () => {
  it('finds an invader by position and ignores the gaps between them', () => {
    const play = fresh();
    const first = { x: play.offsetX + 5, y: play.offsetY + 5 };
    const inGap = { x: play.offsetX + INVADER.width + 4, y: play.offsetY + 5 };
    const second = { x: play.offsetX + CELL.width + 5, y: play.offsetY + 5 };

    expect(invaderAt(play, rules, first)).toBe(0);
    expect(invaderAt(play, rules, inGap)).toBeNull();
    expect(invaderAt(play, rules, second)).toBe(1);
    expect(invaderAt(play, rules, { x: -5, y: 5 })).toBeNull();
  });

  it('does not find an invader that is already dead', () => {
    const play = withAlive([5]);

    expect(invaderAt(play, rules, { x: play.offsetX + 5, y: play.offsetY + 5 })).toBeNull();
  });

  it('kills the invader a shot reaches and scores by row', () => {
    const play = fresh();
    const target = { x: play.offsetX + 5, y: play.offsetY + 12 };
    const result = advance(
      { ...play, bullets: [straightShot(target.x, target.y + 3)] },
      0.01,
      rules,
      0,
      MIDDLE
    );

    expect(result.events).toContain('invader-hit');
    expect(invaderCount(result.play)).toBe(invaderCount(play) - 1);
    expect(result.play.score).toBe(pointsFor(0));
    expect(result.play.bullets).toHaveLength(0);
    expect(pointsFor(0)).toBeGreaterThan(pointsFor(3));
  });
});

describe('the formation', () => {
  it('moves sideways, then turns and drops a row at the edge', () => {
    let play = fresh();
    const startY = play.offsetY;
    for (let step = 0; step < 400 && play.direction === 1; step++) {
      play = advance(play, 0.05, rules, 0, MIDDLE).play;
    }

    expect(play.direction).toBe(-1);
    expect(play.offsetY).toBeGreaterThan(startY);
    expect(play.offsetX + (rules.columns - 1) * CELL.width + INVADER.width).toBeLessThanOrEqual(
      FIELD_WIDTH
    );
  });

  it('speeds up as invaders fall and on later waves', () => {
    const full = formationSpeed(fresh(), rules);
    expect(formationSpeed(withAlive([0, 1]), rules)).toBeGreaterThan(full);
    expect(formationSpeed(newWave(rules, 3), rules)).toBeGreaterThan(full);
  });

  it('turns at the edge of the invaders that are left, not of the whole grid', () => {
    let play = withAlive([0]);
    for (let step = 0; step < 600 && play.direction === 1; step++) {
      play = advance(play, 0.05, rules, 0, MIDDLE).play;
    }

    expect(play.direction).toBe(-1);
    expect(play.offsetX).toBeGreaterThan(FIELD_WIDTH / 2);
  });
});

describe('losing', () => {
  it('shoots from the lowest invader of a column', () => {
    const play = withAlive([0, rules.columns], { enemyFireTimer: 0 });

    const next = advance(play, 0.01, rules, 0, () => 0).play;

    expect(next.enemyBullets).toHaveLength(1);
    expect(next.enemyBullets[0]?.y).toBeGreaterThan(play.offsetY + CELL.height);
  });

  it('costs a life when the ship is hit, then protects it for a moment', () => {
    const play = { ...fresh(), enemyBullets: [{ x: fresh().shipX, y: SHIP.y }] };

    const hit = advance(play, 0.01, rules, 0, MIDDLE);

    expect(hit.events).toContain('life-lost');
    expect(hit.play.lives).toBe(STARTING_LIVES - 1);
    expect(hit.play.invulnerable).toBeGreaterThan(1);
    expect(hit.play.enemyBullets).toHaveLength(0);

    const again = advance(
      { ...hit.play, enemyBullets: [{ x: hit.play.shipX, y: SHIP.y }] },
      0.01,
      rules,
      0,
      MIDDLE
    );
    expect(again.play.lives).toBe(STARTING_LIVES - 1);
  });

  it('loses when the last life is gone', () => {
    const play = { ...fresh(), enemyBullets: [{ x: fresh().shipX, y: SHIP.y }], lives: 1 };

    expect(advance(play, 0.01, rules, 0, MIDDLE).play.status).toBe('lost');
  });

  it('loses when the invaders reach the ship', () => {
    const result = advance({ ...fresh(), offsetY: SHIP.y }, 0.01, rules, 0, MIDDLE);

    expect(result.events).toContain('invaded');
    expect(result.play.status).toBe('lost');
  });

  it('stops changing once the game is over', () => {
    const lost = { ...fresh(), status: 'lost' as const };

    expect(advance(lost, 1, rules, 1, MIDDLE).play).toBe(lost);
    expect(fire(lost)).toBe(lost);
  });
});

describe('waves', () => {
  it('starts the next wave with the score and lives kept and a faster formation', () => {
    const lastOne = withAlive([0], { lives: 2, score: 40 });
    const shot = { ...lastOne, bullets: [straightShot(lastOne.offsetX + 5, lastOne.offsetY + 12)] };

    const result = advance(shot, 0.01, rules, 0, MIDDLE);

    expect(result.events).toContain('wave-cleared');
    expect(result.play.wave).toBe(2);
    expect(result.play.lives).toBe(2);
    expect(result.play.score).toBe(40 + pointsFor(0));
    expect(invaderCount(result.play)).toBe(rules.rows * rules.columns);
    expect(result.play.status).toBe('playing');
  });

  it('wins after clearing the last wave', () => {
    const lastOne = withAlive([0], { wave: rules.waves });
    const shot = { ...lastOne, bullets: [straightShot(lastOne.offsetX + 5, lastOne.offsetY + 12)] };

    expect(advance(shot, 0.01, rules, 0, MIDDLE).play.status).toBe('won');
  });

  it('needs more waves and more invaders on higher levels', () => {
    expect(RULES.hard.waves).toBeGreaterThan(RULES.easy.waves);
    expect(RULES.hard.columns * RULES.hard.rows).toBeGreaterThan(
      RULES.easy.columns * RULES.easy.rows
    );
    expect(RULES.hard.fireInterval).toBeLessThan(RULES.easy.fireInterval);
  });

  it('fits every formation on the field', () => {
    for (const level of Object.values(RULES)) {
      expect((level.columns - 1) * CELL.width + INVADER.width + 24).toBeLessThanOrEqual(
        FIELD_WIDTH
      );
    }
  });
});

describe('power-ups', () => {
  const noDrops: Rules = { ...rules, dropChance: 0 };
  const powered = (kind: keyof Play['powers']): Play => ({
    ...fresh(),
    powers: { ...noPowers(), [kind]: POWER_SECONDS },
  });
  const hitFirstInvader = (play: Play, chanceRules: Rules, random: () => number) => {
    const target = { x: play.offsetX + 5, y: play.offsetY + 12 };
    return advance(
      {
        ...play,
        bullets: [{ ...straightShot(target.x, target.y + 3), isExplosive: play.powers.blast > 0 }],
      },
      0.01,
      chanceRules,
      0,
      random
    );
  };

  it('drops a package when the chance comes up and none when it does not', () => {
    const lucky = hitFirstInvader(fresh(), rules, ALWAYS_DROP);
    expect(lucky.play.drops).toHaveLength(1);
    expect(POWER_KINDS).toContain(lucky.play.drops[0]?.kind);

    expect(hitFirstInvader(fresh(), noDrops, ALWAYS_DROP).play.drops).toHaveLength(0);
    expect(hitFirstInvader(fresh(), rules, () => 0.99).play.drops).toHaveLength(0);
  });

  it('lets a package fall and catches it with the ship', () => {
    const play = fresh();
    const above = { kind: 'rapid' as const, x: play.shipX, y: SHIP.y - 20 };
    const result = advance({ ...play, drops: [above] }, 0.2, rules, 0, MIDDLE);

    expect(result.events).toContain('power-up');
    expect(result.play.drops).toHaveLength(0);
    expect(result.play.powers.rapid).toBe(POWER_SECONDS);
  });

  it('loses a package that is missed off the bottom of the field', () => {
    const play = fresh();
    const missed = { kind: 'multi' as const, x: 20, y: 470 };
    const result = advance({ ...play, drops: [missed], shipX: 300 }, 0.5, rules, 0, MIDDLE);

    expect(result.play.drops).toHaveLength(0);
    expect(result.play.powers.multi).toBe(0);
  });

  it('runs a power-up out after its time', () => {
    const later = advance(powered('rapid'), POWER_SECONDS + 1, rules, 0, MIDDLE).play;

    expect(later.powers.rapid).toBe(0);
  });

  it('keeps the powers into the next wave', () => {
    expect(newWave(rules, 2, powered('spread')).powers.spread).toBe(POWER_SECONDS);
  });

  it('shoots faster with rapid fire, even with shots in the air', () => {
    const first = fire(powered('rapid'));
    const second = fire({ ...first, cooldown: 0 });

    expect(second.bullets).toHaveLength(2);
    expect(first.cooldown).toBeLessThan(fire(fresh()).cooldown);
  });

  it('fires three side by side with multi shot', () => {
    const volley = fire(powered('multi')).bullets;

    expect(volley).toHaveLength(3);
    expect(new Set(volley.map((bullet) => bullet.x)).size).toBe(3);
    expect(volley.every((bullet) => bullet.velocityX === 0)).toBe(true);
  });

  it('fans the shots out with spread', () => {
    const volley = fire(powered('spread')).bullets;

    expect(volley).toHaveLength(3);
    expect(volley.map((bullet) => Math.sign(bullet.velocityX)).sort()).toEqual([-1, 0, 1]);
  });

  it('combines multi and spread into nine shots', () => {
    const both = { ...fresh(), powers: { ...noPowers(), multi: 5, spread: 5 } };

    expect(fire(both).bullets).toHaveLength(9);
  });

  it('takes the neighbours down with an explosive shot', () => {
    const result = hitFirstInvader(powered('blast'), noDrops, MIDDLE);

    // The corner invader and its three neighbours.
    expect(invaderCount(result.play)).toBe(invaderCount(fresh()) - 4);
    expect(result.events).toContain('explosion');
    expect(result.play.explosions).toHaveLength(1);
  });

  it('lets an explosion fade away', () => {
    const blasted = hitFirstInvader(powered('blast'), noDrops, MIDDLE).play;

    expect(advance(blasted, 1, rules, 0, MIDDLE).play.explosions).toHaveLength(0);
  });

  it('hands out few packages early and more later', () => {
    const chances = [1, 2].map((wave) => dropChanceFor(rules, wave));

    expect(chances[0]).toBeLessThan(chances[1] as number);
    expect(chances[1]).toBeCloseTo(rules.dropChance);
    expect(dropChanceFor(RULES.hard, 1)).toBeLessThan(dropChanceFor(RULES.hard, 4));
  });

  it('keeps the strong powers for the later waves', () => {
    expect(unlockedPowers(RULES.hard, 1)).toEqual(['rapid']);
    expect(unlockedPowers(RULES.hard, 2)).toEqual(['rapid', 'multi']);
    expect(unlockedPowers(RULES.hard, 3)).toEqual(['rapid', 'multi', 'spread']);
    expect(unlockedPowers(RULES.hard, 4)).toEqual(POWER_KINDS);
    expect(unlockedPowers(rules, 2)).toEqual(POWER_KINDS);
  });
});
