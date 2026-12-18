import type { Difficulty } from '@/types/game';

import { COUNTRIES } from '@/libraries/constants/countries';
import { drawFresh } from '@/libraries/utilities/fresh-picks';
import { randomInt, shuffle } from '@/libraries/utilities/random';

export const ROUND_COUNT = 4;
export const ITEMS_PER_ROUND = 5;

export interface Challenge {
  direction: Direction;
  items: Item[];
  kind: ChallengeKind;
  /** Only for curated sets. */
  set?: { id: string; measure: string; title: string; unit: string };
}

export type ChallengeKind = 'area' | 'set' | 'westEast';
export interface CuratedSet {
  id: string;
  items: readonly { label: string; value: number }[];
  measure: string;
  title: string;
  unit: string;
}

export type Direction = 'asc' | 'desc';

export interface Item {
  id: string;
  label: string;
  value: number;
}

/** Item ids in the order the player should arrange them. */
export function correctOrder(challenge: Challenge): string[] {
  const sorted = [...challenge.items].sort((firstItem, secondItem) =>
    challenge.direction === 'asc'
      ? firstItem.value - secondItem.value
      : secondItem.value - firstItem.value
  );
  return sorted.map((item) => item.id);
}

/** Picks `count` items whose values are pairwise clearly different, so the right order is never debatable. */
export function pickApart(
  items: readonly Item[],
  count: number,
  apart: (firstValue: number, secondValue: number) => boolean
): Item[] {
  for (let attempt = 0; attempt < 60; attempt++) {
    const chosen: Item[] = [];
    for (const item of shuffle(items)) {
      if (chosen.every((otherItem) => apart(otherItem.value, item.value))) chosen.push(item);
      if (chosen.length === count) return chosen;
    }
  }
  throw new Error('Not enough clearly different items to build a challenge');
}

/** How many items are in exactly the right position. */
export function scoreOrder(order: readonly string[], correct: readonly string[]): number {
  return order.filter((id, index) => id === correct[index]).length;
}

const direction = (): Direction => (randomInt(0, 2) === 0 ? 'asc' : 'desc');

const ratioApart = (ratio: number) => (firstValue: number, secondValue: number) =>
  Math.max(firstValue, secondValue) / Math.max(1, Math.min(firstValue, secondValue)) >= ratio;

export function buildChallenges(sets: readonly CuratedSet[]): Challenge[] {
  const toItems = (rows: { id: string; label: string; value: number }[]): Item[] => rows;

  const westEast: Challenge = {
    direction: 'asc', // west → east
    items: pickApart(
      toItems(
        COUNTRIES.map((country) => ({ id: country.code, label: country.name, value: country.lng }))
      ),
      ITEMS_PER_ROUND,
      (firstValue, secondValue) => Math.abs(firstValue - secondValue) >= 8
    ),
    kind: 'westEast',
  };
  const area: Challenge = {
    direction: direction(),
    items: pickApart(
      toItems(
        COUNTRIES.map((country) => ({ id: country.code, label: country.name, value: country.area }))
      ),
      ITEMS_PER_ROUND,
      ratioApart(1.4)
    ),
    kind: 'area',
  };
  const curated: Challenge[] = drawFresh(
    { keyOf: (set) => set.id, scope: 'line-up' },
    sets,
    ROUND_COUNT - 2
  ).map((set) => ({
    direction: direction(),
    items: pickApart(
      set.items.map((index) => ({
        id: `${set.id}:${index.label}`,
        label: index.label,
        value: index.value,
      })),
      ITEMS_PER_ROUND,
      (firstValue, secondValue) => firstValue !== secondValue
    ),
    kind: 'set',
    set: { id: set.id, measure: set.measure, title: set.title, unit: set.unit },
  }));
  return shuffle([westEast, area, ...curated]);
}

const SWAPS: Record<Difficulty, [number, number]> = { easy: [3, 4], hard: [0, 1], medium: [1, 2] };

/** The CPU "knows" the order but slips: it makes a few mistaken adjacent swaps, fewer on harder levels. */
export function cpuOrder(correct: readonly string[], difficulty: Difficulty): string[] {
  const [min, max] = SWAPS[difficulty];
  const order = [...correct];
  const swaps = randomInt(min, max + 1);
  for (let index = 0; index < swaps; index++) {
    const swapIndex = randomInt(0, order.length - 1);
    [order[swapIndex], order[swapIndex + 1]] = [
      order[swapIndex + 1] as string,
      order[swapIndex] as string,
    ];
  }
  return order;
}

export function judge(you: number, cpu: number): 'draw' | 'lose' | 'win' {
  return you === cpu ? 'draw' : you > cpu ? 'win' : 'lose';
}

export function moveItem<T>(list: readonly T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length || from === to) return [...list];
  const copy = [...list];
  const [moved] = copy.splice(from, 1);
  copy.splice(to, 0, moved as T);
  return copy;
}
