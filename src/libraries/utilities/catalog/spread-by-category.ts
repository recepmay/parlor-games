import { drawFromSeed } from '@/libraries/utilities/game/seeded-random';

/**
 * The catalog grid has two to six columns, depending on the screen. Phones (two) and laptops (four)
 * are the most common, so their layouts count for more.
 */
const COLUMN_WEIGHTS = [
  { columns: 2, weight: 3 },
  { columns: 3, weight: 2 },
  { columns: 4, weight: 3 },
  { columns: 5, weight: 1 },
  { columns: 6, weight: 1 },
] as const;

/** A clash costs more the closer the two tiles sit: beside, above, then diagonal. */
const SIDE_CLASH_COST = 6;
const ABOVE_CLASH_COST = 6;
const DIAGONAL_CLASH_COST = 3;

const SWAP_ATTEMPTS = 30000;
const SEED = 20261217;

/**
 * Orders items so that ones of the same category are not clustered, whatever the number of columns.
 * It starts from an even spread and then swaps pairs of tiles whenever that leaves fewer same-colour
 * tiles touching. The random choices are seeded, so every visit shows the same order.
 */
export function spreadByCategory<Item, Category extends string>(
  items: readonly Item[],
  categoryOf: (item: Item) => Category
): Item[] {
  const order = evenlySpaced(items, categoryOf);
  if (order.length < 2) return order;

  let seed = SEED;

  const drawPlace = () => {
    const draw = drawFromSeed(seed);
    seed = draw.nextSeed;

    return Math.floor(draw.value * order.length);
  };

  let bestCost = clashCost(order.map(categoryOf));

  for (let attempt = 0; attempt < SWAP_ATTEMPTS; attempt += 1) {
    const first = drawPlace();
    const second = drawPlace();
    if (first === second) continue;
    [order[first], order[second]] = [order[second] as Item, order[first] as Item];
    const cost = clashCost(order.map(categoryOf));

    if (cost <= bestCost) {
      bestCost = cost;
    } else {
      [order[first], order[second]] = [order[second] as Item, order[first] as Item];
    }
  }

  return order;
}

/** Adds up how many same-category tiles touch each other, for every column count. */
function clashCost(categories: readonly string[]): number {
  let cost = 0;
  categories.forEach((category, position) => {
    for (const { columns, weight } of COLUMN_WEIGHTS) {
      const column = position % columns;
      let clash = 0;
      if (column > 0 && categories[position - 1] === category) clash += SIDE_CLASH_COST;
      if (categories[position - columns] === category) clash += ABOVE_CLASH_COST;

      if (column > 0 && categories[position - columns - 1] === category) {
        clash += DIAGONAL_CLASH_COST;
      }

      if (column < columns - 1 && categories[position - columns + 1] === category) {
        clash += DIAGONAL_CLASH_COST;
      }

      cost += clash * weight;
    }
  });

  return cost;
}

/** The starting point: every category's items placed at evenly spaced positions along the list. */
function evenlySpaced<Item, Category extends string>(
  items: readonly Item[],
  categoryOf: (item: Item) => Category
): Item[] {
  const groups = new Map<Category, Item[]>();

  for (const item of items) {
    const category = categoryOf(item);
    groups.set(category, [...(groups.get(category) ?? []), item]);
  }

  return [...groups.values()]
    .flatMap((group) =>
      group.map((item, index) => ({
        idealPlace: ((index + 0.5) * items.length) / group.length,
        item,
      }))
    )
    .toSorted((first, second) => first.idealPlace - second.idealPlace)
    .map(({ item }) => item);
}
