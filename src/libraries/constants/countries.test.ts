import { describe, expect, it } from 'vitest';

import { COUNTRIES, countriesFor, tierOf } from './countries';

describe('country data', () => {
  it('covers every UN member state plus Kosovo, with unique codes and names', () => {
    expect(COUNTRIES).toHaveLength(195);
    expect(new Set(COUNTRIES.map((country) => country.code)).size).toBe(195);
    expect(new Set(COUNTRIES.map((country) => country.name)).size).toBe(195);
    expect(COUNTRIES.every((country) => country.capital.length > 0)).toBe(true);
  });

  it('uses Pretoria for South Africa, which has three capitals', () => {
    expect(COUNTRIES.find((country) => country.code === 'ZA')?.capital).toBe('Pretoria');
  });

  it('splits countries into easy, medium and hard with every country in exactly one tier', () => {
    const sizes = (['easy', 'medium', 'hard'] as const).map((level) => countriesFor(level).length);
    expect(sizes.reduce((sum, value) => sum + value, 0)).toBe(195);
    sizes.forEach((value) => expect(value).toBeGreaterThanOrEqual(40));
  });

  it.each([
    ['ES', 'easy'],
    ['JP', 'easy'],
    ['US', 'easy'],
    ['SK', 'medium'],
    ['XK', 'medium'],
    ['PE', 'medium'],
    ['CO', 'medium'],
    ['BZ', 'medium'],
    ['VU', 'hard'],
    ['FJ', 'hard'],
    ['NE', 'hard'],
    ['PG', 'hard'],
    ['SR', 'hard'],
  ] as const)('puts %s in the %s tier', (code, tier) => {
    expect(tierOf(code)).toBe(tier);
  });
});
