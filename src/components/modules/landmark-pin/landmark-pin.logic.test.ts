import { describe, expect, it } from 'vitest';

import { LANDMARKS } from '@/libraries/constants/game-data/landmarks';
import { LEVELS } from '@/types/game';

import { cpuGuess, landmarksFor, pickLandmarks, ROUNDS, roundWinner } from './landmark-pin.logic';

describe('landmark data', () => {
  it('has real coordinates and a unique, spoiler-free hint for every landmark', () => {
    for (const landmark of LANDMARKS) {
      expect(Math.abs(landmark.lat)).toBeLessThanOrEqual(90);
      expect(Math.abs(landmark.lng)).toBeLessThanOrEqual(180);
      expect(landmark.hint.toLowerCase()).not.toContain(landmark.name.toLowerCase());
    }

    expect(new Set(LANDMARKS.map((landmark) => landmark.name)).size).toBe(LANDMARKS.length);
  });

  it('has enough landmarks at each level to fill several games', () => {
    for (const difficulty of LEVELS) {
      expect(landmarksFor(difficulty).length, difficulty).toBeGreaterThanOrEqual(ROUNDS * 3);
    }

    expect(LANDMARKS.length).toBeGreaterThanOrEqual(250);
  });

  it('uses each Wikipedia article for one landmark only, so no two rounds show the same picture', () => {
    const titles = LANDMARKS.map((landmark) => landmark.wikipediaTitle);

    expect(new Set(titles).size).toBe(titles.length);
  });
});

describe('landmark rounds', () => {
  it('picks distinct landmarks of the right level', () => {
    const picked = pickLandmarks('easy');

    expect(picked).toHaveLength(ROUNDS);
    expect(new Set(picked.map((landmark) => landmark.name)).size).toBe(ROUNDS);
    expect(picked.every((landmark) => landmark.level === 'easy')).toBe(true);
  });

  it('keeps the CPU guess closer on hard than on easy, on average', () => {
    const target = { lat: 48.8584, lng: 2.2945 };

    const average = (difficulty: 'easy' | 'hard') => {
      let total = 0;

      for (let index = 0; index < 300; index += 1) {
        const guess = cpuGuess(target, difficulty);
        total += Math.hypot(guess.lat - target.lat, guess.lng - target.lng);
      }

      return total / 300;
    };

    expect(average('hard')).toBeLessThan(average('easy'));
  });

  it('gives the round to whoever is closer', () => {
    expect(roundWinner(100, 900)).toBe('you');
    expect(roundWinner(900, 100)).toBe('cpu');
    expect(roundWinner(100, 100)).toBe('draw');
  });
});
