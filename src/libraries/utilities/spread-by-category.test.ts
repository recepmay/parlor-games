import { describe, expect, it } from 'vitest';

import { spreadByCategory } from '@/libraries/utilities/spread-by-category';

const categoryOf = (item: { category: string }) => item.category;

function buildItems(counts: Record<string, number>) {
  return Object.entries(counts).flatMap(([category, count]) =>
    Array.from({ length: count }, (_, index) => ({ category, name: `${category}-${index}` }))
  );
}

describe('spreadByCategory', () => {
  const items = buildItems({ brain: 12, quick: 10, word: 3, world: 2 });

  it('keeps every item exactly once', () => {
    const spread = spreadByCategory(items, categoryOf);
    expect(spread).toHaveLength(items.length);
    expect(new Set(spread.map((item) => item.name))).toEqual(
      new Set(items.map((item) => item.name))
    );
  });

  it('gives the same order every time', () => {
    expect(spreadByCategory(items, categoryOf)).toEqual(spreadByCategory(items, categoryOf));
  });

  it('rarely puts two tiles of one category side by side', () => {
    const spread = spreadByCategory(items, categoryOf);
    const neighbours = spread.filter(
      (item, position) => position > 0 && spread[position - 1]?.category === item.category
    );
    expect(neighbours.length).toBeLessThanOrEqual(2);
  });

  it('does not bunch the small categories together', () => {
    const spread = spreadByCategory(items, categoryOf);
    const places = spread.flatMap((item, position) => (item.category === 'word' ? [position] : []));
    expect(Math.max(...places) - Math.min(...places)).toBeGreaterThan(spread.length / 3);
  });

  it('handles empty and single-item lists', () => {
    expect(spreadByCategory([], categoryOf)).toEqual([]);
    expect(spreadByCategory(items.slice(0, 1), categoryOf)).toEqual(items.slice(0, 1));
  });
});
