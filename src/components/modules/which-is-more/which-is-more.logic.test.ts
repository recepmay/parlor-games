import { describe, expect, it } from 'vitest';

import content from '@/locales/en/content/which-is-more.json';

import { buildPairs, pairFrom, ROUND_COUNT, winnerOf } from './which-is-more.logic';

describe('which is more', () => {
  it('builds ten pairs with two different contenders and a clear winner', () => {
    for (let index = 0; index < 40; index++) {
      const pairs = buildPairs(content.groups);
      expect(pairs).toHaveLength(ROUND_COUNT);
      pairs.forEach((pair) => {
        expect(pair.first.label).not.toBe(pair.second.label);
        expect(pair.first.value).not.toBe(pair.second.value);
        expect(winnerOf(pair).value).toBe(Math.max(pair.first.value, pair.second.value));
      });
    }
  });

  it('keeps contenders in a pair close in kind (same group)', () => {
    const labelsByGroup = new Map(
      content.groups.map((group) => [group.id, new Set(group.items.map((index) => index.label))])
    );

    buildPairs(content.groups)
      .filter((pair) => pair.kind === 'group')
      .forEach((pair) => {
        const labels = labelsByGroup.get(pair.groupId as string);
        expect(labels?.has(pair.first.label) && labels?.has(pair.second.label)).toBe(true);
      });
  });

  it('respects the minimum ratio and gap when picking a pair', () => {
    const items = [
      { label: 'a', value: 10 },
      { label: 'b', value: 11 },
      { label: 'c', value: 40 },
    ];

    for (let index = 0; index < 30; index++) {
      const found = pairFrom(items, 2);
      expect(found).not.toBeNull();
      const [firstContender, secondContender] = found ?? [];
      expect(
        Math.max(firstContender?.value ?? 0, secondContender?.value ?? 0) /
          Math.min(firstContender?.value ?? 1, secondContender?.value ?? 1)
      ).toBeGreaterThanOrEqual(2);
    }

    expect(
      pairFrom(
        [
          { label: 'a', value: 1 },
          { label: 'b', value: 1 },
        ],
        1
      )
    ).toBeNull();
  });
});
