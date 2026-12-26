import { describe, expect, it } from 'vitest';

import { cellAt, columnOf, neighboursOf, rowOf } from './grid';

describe('cells of a grid', () => {
  it('counts row after row', () => {
    expect(cellAt(5, 0, 4)).toBe(4);
    expect(cellAt(5, 1, 0)).toBe(5);
    expect(cellAt(5, 3, 2)).toBe(17);
  });

  it('finds the row and column of a cell again', () => {
    for (let cell = 0; cell < 30; cell++) {
      expect(cellAt(6, rowOf(6, cell), columnOf(6, cell))).toBe(cell);
    }
  });
});

describe('neighboursOf', () => {
  it('finds the cells above, below, left and right', () => {
    expect(neighboursOf(5, 12)).toEqual([7, 17, 11, 13]);
  });

  it('stays inside the grid at a corner and at an edge', () => {
    expect(neighboursOf(5, 0)).toEqual([5, 1]);
    expect(neighboursOf(5, 24)).toEqual([19, 23]);
    expect(neighboursOf(5, 9)).toEqual([4, 14, 8]);
  });
});
