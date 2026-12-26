import { describe, expect, it } from 'vitest';

import { shipJoins } from './ship-joins';

describe('shipJoins', () => {
  it('joins the cells of one ship across', () => {
    const joins = shipJoins([{ cells: [0, 1, 2] }], 6);

    expect(joins.get(0)).toBe('right');
    expect(joins.get(1)).toBe('right');
    expect(joins.get(2)).toBeUndefined();
  });

  it('joins the cells of one ship downwards', () => {
    const joins = shipJoins([{ cells: [3, 9] }], 6);

    expect(joins.get(3)).toBe('down');
    expect(joins.get(9)).toBeUndefined();
  });

  it('keeps two ships apart that lie end to end', () => {
    const joins = shipJoins([{ cells: [0, 1] }, { cells: [2, 3, 4] }], 6);

    expect(joins.get(1)).toBeUndefined();
    expect(joins.get(2)).toBe('right');
  });
});
