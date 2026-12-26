/**
 * A small deterministic random number generator (mulberry32). Games that keep their own seed
 * in their state can replay the same run exactly, which makes their rules testable.
 */
export interface SeededDraw {
  /** The seed to pass to the next draw. */
  nextSeed: number;
  /** A number from 0 up to, but not including, 1. */
  value: number;
}

const UINT32_RANGE = 4294967296;

export function drawFromSeed(seed: number): SeededDraw {
  const nextSeed = (seed + 0x6d2b79f5) >>> 0;
  let mixed = nextSeed;
  mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1);
  mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);

  return { nextSeed, value: ((mixed ^ (mixed >>> 14)) >>> 0) / UINT32_RANGE };
}

/** A whole number from `lowest` up to, but not including, `highest`. */
export function drawIntegerFromSeed(
  seed: number,
  lowest: number,
  highest: number
): { nextSeed: number; value: number } {
  const draw = drawFromSeed(seed);

  return { nextSeed: draw.nextSeed, value: lowest + Math.floor(draw.value * (highest - lowest)) };
}

/** A seed for a new run. Tests pass their own so that the run is the same every time. */
export const freshSeed = (): number => Math.floor(Math.random() * UINT32_RANGE);

/** Wraps a seed as a function that returns the next number each time it is called. */
export function randomFromSeed(seed: number): () => number {
  let current = seed;

  return () => {
    const draw = drawFromSeed(current);
    current = draw.nextSeed;

    return draw.value;
  };
}
