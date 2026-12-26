import { describe, expect, it } from 'vitest';

import { buildOptions } from './choices';

const pool = ['a', 'b', 'c', 'd', 'e', 'f', 'a'];

describe('buildOptions', () => {
  it('always includes the correct answer exactly once, with unique labels', () => {
    for (let index = 0; index < 100; index++) {
      const options = buildOptions('a', pool, (option) => option);
      expect(options).toHaveLength(4);
      expect(options.filter((option) => option === 'a')).toHaveLength(1);
      expect(new Set(options).size).toBe(4);
    }
  });

  it('prefers matching distractors but still fills up', () => {
    const options = buildOptions(
      'a',
      pool,
      (option) => option,
      4,
      (option) => option === 'b' || option === 'c'
    );

    expect(options).toContain('b');
    expect(options).toContain('c');
    expect(options).toHaveLength(4);
  });

  it('returns fewer options when the pool is too small', () => {
    expect(buildOptions('a', ['a', 'b'], (option) => option)).toHaveLength(2);
  });
});
