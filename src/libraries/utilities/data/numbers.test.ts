import { describe, expect, it } from 'vitest';

import { isPrime } from './numbers';

describe('isPrime', () => {
  it('knows the primes below 30', () => {
    const numbers = Array.from({ length: 30 }, (_, index) => index);
    expect(numbers.filter(isPrime)).toEqual([2, 3, 5, 7, 11, 13, 17, 19, 23, 29]);
  });

  it('never calls a fraction or a negative number prime', () => {
    expect([2.5, -3].some(isPrime)).toBe(false);
  });
});
