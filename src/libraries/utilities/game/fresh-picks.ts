import { shuffle } from './random';

/** Tells a draw which items this game has dealt before: a name for the game, and a key for each item. */
export interface FreshMemory<T> {
  keyOf: (item: T) => string;
  /** One list of dealt items is kept for each scope, usually the game's name. */
  scope: string;
}

const STORAGE_PREFIX = 'bentolino-fresh:';

/** The most keys kept for one scope. The oldest are forgotten first. */
const MAXIMUM_REMEMBERED = 3000;

/** Draws `count` items, preferring the ones this player has not seen, and remembers them. */
export function drawFresh<T>(memory: FreshMemory<T>, items: readonly T[], count: number): T[] {
  const dealt = orderFresh(memory, items).slice(0, count);
  rememberDealt(memory, dealt);

  return dealt;
}

/**
 * Puts the items in the order to deal them: those not dealt before first, in random order, then
 * the ones dealt before, the longest ago first. Nothing comes back until everything else has been seen.
 */
export function orderFresh<T>(
  memory: FreshMemory<T>,
  items: readonly T[],
  shuffleItems: <Item>(list: readonly Item[]) => Item[] = shuffle
): T[] {
  const dealtKeys = readKeys(memory.scope);
  const dealtAt = new Map(dealtKeys.map((key, position) => [key, position]));
  const unseen = items.filter((item) => !dealtAt.has(memory.keyOf(item)));

  const seen = items
    .filter((item) => dealtAt.has(memory.keyOf(item)))
    .sort(
      (first, second) =>
        (dealtAt.get(memory.keyOf(first)) ?? 0) - (dealtAt.get(memory.keyOf(second)) ?? 0)
    );

  return [...shuffleItems(unseen), ...seen];
}

/** Notes that these items were dealt, so that they come last the next time. */
export function rememberDealt<T>(memory: FreshMemory<T>, items: readonly T[]): void {
  const dealtKeys = new Set(items.map(memory.keyOf));
  writeKeys(memory.scope, [
    ...readKeys(memory.scope).filter((key) => !dealtKeys.has(key)),
    ...dealtKeys,
  ]);
}

function readKeys(scope: string): string[] {
  try {
    const stored = window.localStorage.getItem(STORAGE_PREFIX + scope);
    const parsed: unknown = stored ? JSON.parse(stored) : [];

    return Array.isArray(parsed)
      ? parsed.filter((key): key is string => typeof key === 'string')
      : [];
  } catch {
    return [];
  }
}

function writeKeys(scope: string, keys: readonly string[]): void {
  try {
    window.localStorage.setItem(
      STORAGE_PREFIX + scope,
      JSON.stringify(keys.slice(-MAXIMUM_REMEMBERED))
    );
  } catch {
    // A full or blocked storage only means that the next round may repeat something.
  }
}
