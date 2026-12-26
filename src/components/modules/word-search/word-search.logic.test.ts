import { describe, expect, it } from 'vitest';

import content from '@/locales/en/content/word-search.json';

import {
  buildPuzzle,
  cellsOf,
  cpuPick,
  GRID_SIZE,
  lineBetween,
  matchSelection,
  WINNING_COUNT,
  WORD_COUNT,
} from './word-search.logic';

const pool = content.themes.flatMap((t) => t.words);

describe('word search puzzle', () => {
  it('hides seven distinct words inside a 10×10 grid, readable along their placement', () => {
    for (let index = 0; index < 60; index++) {
      const puzzle = buildPuzzle(content.themes[index % content.themes.length]?.words ?? pool);
      expect(puzzle.grid).toHaveLength(GRID_SIZE);
      puzzle.grid.forEach((row) => expect(row).toHaveLength(GRID_SIZE));
      expect(puzzle.placements).toHaveLength(WORD_COUNT);
      expect(new Set(puzzle.placements.map((placement) => placement.word)).size).toBe(WORD_COUNT);

      for (const placement of puzzle.placements) {
        const spelled = cellsOf(placement)
          .map((cell) => puzzle.grid[cell.row]?.[cell.col])
          .join('');

        expect(spelled).toBe(placement.word);
        cellsOf(placement).forEach((cell) => {
          expect(cell.row).toBeGreaterThanOrEqual(0);
          expect(cell.row).toBeLessThan(GRID_SIZE);
          expect(cell.col).toBeGreaterThanOrEqual(0);
          expect(cell.col).toBeLessThan(GRID_SIZE);
        });
      }
    }
  });

  it('uses all eight directions across many puzzles, including backwards', () => {
    const seen = new Set<string>();
    for (let index = 0; index < 80; index++)
      buildPuzzle(pool).placements.forEach((placement) =>
        seen.add(`${placement.dRow},${placement.dCol}`)
      );
    expect(seen.size).toBe(8);
  });

  it('only allows selections along a row, column or diagonal', () => {
    expect(lineBetween({ col: 2, row: 2 }, { col: 5, row: 2 })).toHaveLength(4);
    expect(lineBetween({ col: 2, row: 2 }, { col: 5, row: 5 })).toHaveLength(4);
    expect(lineBetween({ col: 5, row: 5 }, { col: 8, row: 2 })).toHaveLength(4);
    expect(lineBetween({ col: 0, row: 0 }, { col: 2, row: 1 })).toBeNull();
  });

  it('matches a selection forwards or backwards, but only words still hidden', () => {
    const grid = [['t', 'i', 'g', 'e', 'r']];
    const forward = [0, 1, 2, 3, 4].map((col) => ({ col, row: 0 }));
    expect(matchSelection(grid, forward, ['tiger', 'zebra'])).toBe('tiger');
    expect(matchSelection(grid, [...forward].reverse(), ['tiger'])).toBe('tiger');
    expect(matchSelection(grid, forward, ['zebra'])).toBeNull();
    expect(matchSelection(grid, forward.slice(0, 1), ['tiger'])).toBeNull();
  });

  it('a majority of the seven words is four', () => {
    expect(WINNING_COUNT).toBe(4);
  });

  it('the CPU only picks words that are still hidden', () => {
    expect(cpuPick([])).toBeNull();
    for (let index = 0; index < 50; index++) expect(['a', 'bb']).toContain(cpuPick(['a', 'bb']));
  });
});
