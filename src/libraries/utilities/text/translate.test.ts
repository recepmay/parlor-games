import { describe, expect, it } from 'vitest';

import { interpolate } from './translate';

describe('interpolate', () => {
  it('fills placeholders and leaves unknown ones alone', () => {
    expect(interpolate('{name} has {count}', { name: 'Ada' })).toBe('Ada has {count}');
  });

  it('picks the singular for one and the plural for any other number', () => {
    const template = '{count} {count:tile|tiles}';

    expect(interpolate(template, { count: 1 }, 'You')).toBe('1 tile');
    expect(interpolate(template, { count: 0 }, 'You')).toBe('0 tiles');
    expect(interpolate(template, { count: 12 }, 'You')).toBe('12 tiles');
  });

  it('picks the word that fits who the sentence is about', () => {
    const template = '{name} {name:win|wins}. {name}{name:r|} pit.';

    expect(interpolate(template, { name: 'You' }, 'You')).toBe('You win. Your pit.');
    expect(interpolate(template, { name: 'CPU' }, 'You')).toBe('CPU wins. CPU pit.');
  });
});
