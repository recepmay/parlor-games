import { describe, expect, it } from 'vitest';

import {
  buildSchedule,
  claimByPlayer,
  claimsByCpu,
  DURATION_MS,
  FEEDBACK_MS,
  HOLE_COUNT,
  isLive,
  judge,
  POINTS,
  type Spawn,
  tally,
} from './mole-hole.logic';

const mole = (over: Partial<Spawn> = {}): Spawn => ({
  at: 1000,
  cpuAt: null,
  hole: 0,
  id: 0,
  kind: 'mole',
  life: 800,
  ...over,
});

describe('mole hole schedule', () => {
  it('has nine holes and fits inside the round', () => {
    expect(HOLE_COUNT).toBe(9);

    for (const difficulty of ['easy', 'medium', 'hard'] as const) {
      const schedule = buildSchedule(difficulty);
      expect(schedule.length).toBeGreaterThan(20);

      for (const spawn of schedule) {
        expect(spawn.hole).toBeGreaterThanOrEqual(0);
        expect(spawn.hole).toBeLessThan(HOLE_COUNT);
        expect(spawn.at + spawn.life).toBeLessThanOrEqual(DURATION_MS);
      }
    }
  });

  it('never reuses a hole while its previous target or hit feedback is still showing', () => {
    for (let run = 0; run < 50; run++) {
      const byHole = new Map<number, Spawn>();

      for (const spawn of buildSchedule('hard')) {
        const previousSpawn = byHole.get(spawn.hole);
        if (previousSpawn)
          expect(spawn.at).toBeGreaterThanOrEqual(
            previousSpawn.at + previousSpawn.life + FEEDBACK_MS
          );
        byHole.set(spawn.hole, spawn);
      }
    }
  });

  it('opens with regular moles only, then mixes in every other kind', () => {
    for (let run = 0; run < 20; run++)
      expect(
        buildSchedule('medium')
          .slice(0, 3)
          .every((spawn) => spawn.kind === 'mole')
      ).toBe(true);

    const kinds = new Set(
      Array.from({ length: 40 }, () => buildSchedule('medium'))
        .flat()
        .map((spawn) => spawn.kind)
    );

    expect([...kinds].sort()).toEqual(['bomb', 'golden', 'mole', 'sick']);
  });

  it('pays golden most, then regular, then sick, and punishes bombs', () => {
    expect(POINTS.golden).toBeGreaterThan(POINTS.mole);
    expect(POINTS.mole).toBeGreaterThan(POINTS.sick);
    expect(POINTS.sick).toBeGreaterThan(0);
    expect(POINTS.bomb).toBeLessThan(0);
  });

  it('golden moles stay up for a shorter time', () => {
    const all = Array.from({ length: 30 }, () => buildSchedule('hard')).flat();

    const averageLife = (kind: string) => {
      const lives = all
        .filter((spawn) => spawn.kind === kind)
        .map((spawn) => spawn.life / (1000 - (300 * spawn.at) / DURATION_MS));

      return lives.reduce((sum, value) => sum + value, 0) / lives.length;
    };

    expect(averageLife('golden')).toBeLessThan(averageLife('mole'));
  });

  it('only schedules a CPU tap inside the target lifetime', () => {
    for (const spawn of buildSchedule('easy')) {
      if (spawn.cpuAt !== null) {
        expect(spawn.cpuAt).toBeGreaterThanOrEqual(spawn.at);
        expect(spawn.cpuAt).toBeLessThan(spawn.at + spawn.life);
      }
    }
  });

  it('a hard CPU takes more moles and fewer bombs than an easy one', () => {
    const rate = (difficulty: 'easy' | 'hard', kind: 'bomb' | 'mole') => {
      const all = Array.from({ length: 60 }, () => buildSchedule(difficulty))
        .flat()
        .filter((spawn) => (kind === 'bomb') === (spawn.kind === 'bomb'));

      return all.filter((spawn) => spawn.cpuAt !== null).length / all.length;
    };

    expect(rate('hard', 'mole')).toBeGreaterThan(rate('easy', 'mole'));
    expect(rate('hard', 'bomb')).toBeLessThan(rate('easy', 'bomb'));
  });
});

describe('mole hole claims', () => {
  it('lets the player claim a live target once', () => {
    const spawn = mole();
    const first = claimByPlayer({}, spawn, 1200);
    expect(first[0]).toEqual({ at: 1200, by: 'you' });
    expect(claimByPlayer(first, spawn, 1300)).toBe(first);
  });

  it('ignores taps before it appears or after it is gone', () => {
    const spawn = mole();
    expect(claimByPlayer({}, spawn, 999)).toEqual({});
    expect(claimByPlayer({}, spawn, 1800)).toEqual({});
    expect(isLive(spawn, {}, 1799)).toBe(true);
  });

  it('gives the target to whoever is first', () => {
    const spawn = mole({ cpuAt: 1300 });
    expect(claimByPlayer({}, spawn, 1250)[0]?.by).toBe('you');
    expect(claimByPlayer({}, spawn, 1300)).toEqual({});
    // A CPU tap that is due is applied, but not over a player claim.
    const playerFirst = claimByPlayer({}, spawn, 1250);
    expect(claimsByCpu(playerFirst, [spawn], 2000)[0]?.by).toBe('you');
    expect(claimsByCpu({}, [spawn], 1299)).toEqual({});
    expect(claimsByCpu({}, [spawn], 1301)[0]).toEqual({ at: 1300, by: 'cpu' });
  });

  it('returns the same object when the CPU has nothing new to do', () => {
    const claims = {};
    expect(claimsByCpu(claims, [mole()], 5000)).toBe(claims);
  });
});

describe('mole hole scoring', () => {
  it("adds each kind's points and subtracts bomb penalties", () => {
    const schedule = [
      mole({ id: 0 }),
      mole({ id: 1 }),
      mole({ id: 2, kind: 'bomb' }),
      mole({ id: 3, kind: 'bomb' }),
      mole({ id: 4, kind: 'golden' }),
      mole({ id: 5, kind: 'sick' }),
    ];

    const claims = {
      0: { at: 1, by: 'you' as const },
      1: { at: 1, by: 'cpu' as const },
      2: { at: 1, by: 'you' as const },
      3: { at: 1, by: 'cpu' as const },
      4: { at: 1, by: 'you' as const },
      5: { at: 1, by: 'cpu' as const },
    };

    expect(tally(claims, schedule)).toEqual({
      cpu: POINTS.mole + POINTS.bomb + POINTS.sick,
      you: POINTS.mole + POINTS.bomb + POINTS.golden,
    });
    expect(tally({}, schedule)).toEqual({ cpu: 0, you: 0 });
  });

  it('judges by points', () => {
    expect(judge(5, 3)).toBe('win');
    expect(judge(-1, 0)).toBe('lose');
    expect(judge(2, 2)).toBe('draw');
  });
});
