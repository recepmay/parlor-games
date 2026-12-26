import { describe, expect, it } from 'vitest';

import { buildRounds, cpuCutPosition, cutScore, fillScore, ROUND_COUNT } from './dead-stop.logic';

describe('clean cut scoring', () => {
  it('scores a perfect cut as 100 and loses 5 points per percent of error', () => {
    expect(cutScore(40, 40)).toBe(100);
    expect(cutScore(43, 40)).toBe(85);
    expect(cutScore(37, 40)).toBe(85);
    expect(cutScore(70, 40)).toBe(0);
  });

  it('scores a fill by how much of the gap the block covers', () => {
    expect(fillScore(30, 30, 20)).toBe(100);
    expect(fillScore(40, 30, 20)).toBe(50);
    expect(fillScore(50, 30, 20)).toBe(0);
    expect(fillScore(5, 30, 20)).toBe(0);
    expect(fillScore(25, 30, 20)).toBe(75);
  });

  it('alternates cut and fill rounds, keeps them on the track, and speeds up', () => {
    const rounds = buildRounds();
    expect(rounds).toHaveLength(ROUND_COUNT);
    rounds.forEach((round, index) => {
      expect(round.kind).toBe(index % 2 === 0 ? 'cut' : 'fill');

      if (round.kind === 'cut') expect(round.target).toBeGreaterThanOrEqual(10);
      else {
        expect(round.gapLeft).toBeGreaterThanOrEqual(4);
        expect(round.gapLeft + round.gapWidth).toBeLessThanOrEqual(97);
      }

      if (index > 0)
        expect(round.speed).toBeGreaterThan((rounds[index - 1] as { speed: number }).speed);
    });
  });

  it('a hard CPU is more accurate than an easy one', () => {
    const meanError = (difficulty: 'easy' | 'hard') =>
      Array.from({ length: 400 }, () => Math.abs(cpuCutPosition(50, difficulty) - 50)).reduce(
        (sum, value) => sum + value,
        0
      ) / 400;

    expect(meanError('hard')).toBeLessThan(meanError('easy'));
  });
});
