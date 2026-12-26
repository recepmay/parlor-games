import type { Difficulty } from '@/types/game';

import { countriesFor } from '@/libraries/constants/game-data/countries';
import { sample, shuffle } from '@/libraries/utilities/game/random';

export const ROUND_COUNT = 10;

export interface Contender {
  label: string;
  value: number;
}

export interface Group {
  id: string;
  items: readonly Contender[];
  question: string;
  unit: string;
}

export interface Pair {
  first: Contender;
  /** Only set for curated groups, which carry their own question and unit. */
  groupId?: string;
  kind: PairKind;
  question?: string;
  second: Contender;
  unit?: string;
}

export type PairKind = 'area' | 'borders' | 'group';

/** The pair's winner is the contender with the greater value. Values are never equal. */
export const winnerOf = (pair: Pair): Contender =>
  pair.first.value > pair.second.value ? pair.first : pair.second;

/** 6 curated pairs, 2 country-area pairs and 2 border-count pairs, shuffled. */
/** Curated groups plus country comparisons; the country ones draw from the level's tier of countries. */
export function buildPairs(groups: readonly Group[], difficulty: Difficulty = 'medium'): Pair[] {
  const pairs: Pair[] = [];
  const order = shuffle(groups);

  for (let index = 0; pairs.length < 6; index++) {
    const group = order[index % order.length] as Group;
    const found = pairFrom(group.items, 1.15);
    if (!found) continue;

    const used = pairs.some(
      (pair) =>
        pair.groupId === group.id &&
        [pair.first.label, pair.second.label].some(
          (label) => label === found[0].label || label === found[1].label
        )
    );

    if (used && index < order.length * 3) continue;
    pairs.push({
      first: found[0],
      groupId: group.id,
      kind: 'group',
      question: group.question,
      second: found[1],
      unit: group.unit,
    });
  }

  const countries = countriesFor(difficulty);
  const areas = countries.map((country) => ({ label: country.name, value: country.area }));
  const borders = countries.map((country) => ({ label: country.name, value: country.borderCount }));
  const usedNames = new Set<string>();

  const fresh = (items: Contender[]) =>
    items.filter((contender) => !usedNames.has(contender.label));

  for (const [kind, source, ratio, gap] of [
    ['area', areas, 1.5, 0],
    ['area', areas, 1.5, 0],
    ['borders', borders, 1, 2],
    ['borders', borders, 1, 2],
  ] as const) {
    const found = pairFrom(sample(fresh(source), 40), ratio, gap);
    if (!found) continue;
    found.forEach((contender) => usedNames.add(contender.label));
    pairs.push({ first: found[0], kind, second: found[1] });
  }

  return shuffle(pairs).slice(0, ROUND_COUNT);
}

/** Two items whose values differ by at least `minRatio`, so the answer is not a coin-flip. */
export function pairFrom(
  items: readonly Contender[],
  minRatio: number,
  minGap = 0
): [Contender, Contender] | null {
  const shuffled = shuffle(items);

  for (const first of shuffled) {
    for (const second of shuffled) {
      if (first === second || first.value === second.value) continue;
      const high = Math.max(first.value, second.value);
      const low = Math.min(first.value, second.value);
      if ((low === 0 ? Infinity : high / low) >= minRatio && high - low >= minGap)
        return [first, second];
    }
  }

  return null;
}
