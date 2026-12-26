export function chance(probability: number): boolean {
  return Math.random() < probability;
}

/** Standard normal sample (Box–Muller). */
export function gaussian(mean = 0, deviation = 1): number {
  const firstUniform = 1 - Math.random();
  const secondUniform = Math.random();

  return (
    mean +
    deviation * Math.sqrt(-2 * Math.log(firstUniform)) * Math.cos(2 * Math.PI * secondUniform)
  );
}

/** A whole number in [minimum, maximum), made from a random number between 0 and 1. */
export function integerFrom(random: number, minimum: number, maximum: number): number {
  const safeRandom = Math.min(Math.max(random, 0), 0.999999);

  return minimum + Math.floor(safeRandom * (maximum - minimum));
}

export function pick<T>(items: readonly T[]): T {
  if (items.length === 0) throw new Error('pick() called with an empty array');

  return items[randomInt(0, items.length)] as T;
}

export function randomBetween(min: number, max: number): number {
  return Math.random() * (max - min) + min;
}

/** Inclusive-exclusive integer in [min, max). */
export function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min)) + min;
}

export function sample<T>(items: readonly T[], count: number): T[] {
  return shuffle(items).slice(0, count);
}

/** Fisher–Yates. Returns a new array. Pass a seeded `random` to get the same order every time. */
export function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const copy = [...items];

  for (let index = copy.length - 1; index > 0; index--) {
    const swapIndex = Math.floor(random() * (index + 1));
    [copy[index], copy[swapIndex]] = [copy[swapIndex] as T, copy[index] as T];
  }

  return copy;
}

export function weightedPick<T>(items: readonly T[], weight: (item: T) => number): T {
  const weights = items.map(weight);
  const total = weights.reduce((sum, value) => sum + value, 0);
  let roll = Math.random() * total;

  for (let index = 0; index < items.length; index++) {
    roll -= weights[index] as number;
    if (roll <= 0) return items[index] as T;
  }

  return items[items.length - 1] as T;
}

/** The same as `pick`, with a random source of the caller's own, such as a seeded one. */
export const pickFrom = <T>(items: readonly T[], random: () => number): T =>
  items[Math.floor(random() * items.length)] as T;
