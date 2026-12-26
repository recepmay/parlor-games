import { drawFromSeed } from '@/libraries/utilities/game/seeded-random';

/** Where one symbol sits on a card. The card is a circle of radius 1, centred on the origin. */
export interface Placement {
  /** Half the width of the symbol, in units of the card's radius. */
  radius: number;
  /** Degrees. */
  rotation: number;
  symbol: number;
  x: number;
  y: number;
}

/** How much of the card the symbols may cover, so that the card never looks crowded. */
const FILL_SHARE = 0.55;
const SIZE_VARIATION = 0.3;
const GAP = 0.04;
const EDGE_GAP = 0.05;
const ATTEMPTS_PER_SYMBOL = 400;
const SHRINK_FACTOR = 0.93;
const MAXIMUM_SHRINKS = 30;

/**
 * Lays the symbols of a card out in a circle: each at its own size, turned its own way, inside the
 * card's edge and clear of the others. The same card and seed always give the same layout.
 */
export function layoutCard(symbols: readonly number[], seed: number): Placement[] {
  let current = seed;

  const next = () => {
    const draw = drawFromSeed(current);
    current = draw.nextSeed;

    return draw.value;
  };

  const baseRadius = Math.sqrt(FILL_SHARE / symbols.length);
  // Sizes are drawn once. If they do not fit, every symbol is shrunk by the same factor and tried again.
  const sizeFactors = symbols.map(() => 1 - SIZE_VARIATION / 2 + next() * SIZE_VARIATION);
  const rotations = symbols.map(() => Math.floor(next() * 360));

  for (let shrink = 0; shrink <= MAXIMUM_SHRINKS; shrink++) {
    const scale = SHRINK_FACTOR ** shrink;
    const radii = sizeFactors.map((factor) => baseRadius * factor * scale);
    const placements = tryPlace(symbols, radii, rotations, next);
    if (placements) return placements;
  }

  throw new Error('Could not lay out a card');
}

function tryPlace(
  symbols: readonly number[],
  radii: readonly number[],
  rotations: readonly number[],
  next: () => number
): null | Placement[] {
  const placements: Placement[] = [];

  // Big symbols go first, because they are the hardest to fit.
  const order = radii
    .map((_, index) => index)
    .sort((first, second) => (radii[second] ?? 0) - (radii[first] ?? 0));

  for (const index of order) {
    const radius = radii[index] as number;
    const room = 1 - radius - EDGE_GAP;
    let placed: null | Placement = null;

    for (let attempt = 0; attempt < ATTEMPTS_PER_SYMBOL && !placed; attempt++) {
      // A random point in a disc, by taking the square root of the distance.
      const distance = Math.sqrt(next()) * room;
      const angle = next() * 2 * Math.PI;
      const x = distance * Math.cos(angle);
      const y = distance * Math.sin(angle);

      const isClear = placements.every(
        (other) => Math.hypot(other.x - x, other.y - y) >= other.radius + radius + GAP
      );

      if (isClear)
        placed = {
          radius,
          rotation: rotations[index] as number,
          symbol: symbols[index] as number,
          x,
          y,
        };
    }

    if (!placed) return null;
    placements.push(placed);
  }

  // Back in the order of the card, so that the same symbol is always found at the same place in the list.
  return symbols.map(
    (symbol) => placements.find((placement) => placement.symbol === symbol) as Placement
  );
}
