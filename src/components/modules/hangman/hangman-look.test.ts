import { describe, expect, it } from 'vitest';

import { createLook, OLD_HAIR_COLORS } from './hangman-look';

const SAMPLE_SIZE = 600;

describe('createLook', () => {
  const looks = Array.from({ length: SAMPLE_SIZE }, () => createLook());

  it('only gives skirts to women and facial hair to men', () => {
    for (const look of looks) {
      if (look.bottom === 'skirt') expect(look.gender).toBe('woman');
      if (look.facialHair !== 'none') expect(look.gender).toBe('man');
    }
  });

  it('puts women in a matching bikini and men in only underwear when lightly dressed', () => {
    for (const look of looks) {
      if (look.top === 'bikini') {
        expect(look.gender).toBe('woman');
        expect(look.bottom).toBe('bikini');
      }
      if (look.bottom === 'underwear') {
        expect(look.gender).toBe('man');
        expect(look.top).toBe('none');
      }
      if (look.gender === 'woman') expect(look.top).not.toBe('none');
    }
  });

  it('gives older figures grey hair', () => {
    for (const look of looks.filter((candidate) => candidate.age === 'old')) {
      expect(OLD_HAIR_COLORS).toContain(look.hairColor);
    }
  });

  it('mixes hair, glasses, tops and bottoms', () => {
    const variety = (pickValue: (look: (typeof looks)[number]) => string) =>
      new Set(looks.map(pickValue)).size;

    expect(variety((look) => look.hairstyle)).toBeGreaterThanOrEqual(9);
    expect(variety((look) => look.glasses)).toBe(4);
    expect(variety((look) => look.hairColor)).toBeGreaterThanOrEqual(10);
    expect(variety((look) => look.top)).toBe(5);
    expect(variety((look) => look.bottom)).toBe(5);
    expect(variety((look) => look.gender)).toBe(2);
    expect(variety((look) => look.age)).toBe(2);
  });
});
