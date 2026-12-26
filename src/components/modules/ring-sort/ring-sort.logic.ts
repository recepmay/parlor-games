import type { Difficulty } from '@/types/game';

/** The ring colors, in the order a puzzle uses them. */
export const RING_COLORS = ['red', 'blue', 'yellow', 'silver', 'green'] as const;

export interface Move {
  from: number;
  to: number;
}

/** The rings on one peg, from the bottom to the top. */
export type Peg = RingColor[];

export type RingColor = (typeof RING_COLORS)[number];

export interface Setup {
  colorCount: number;
  /** A shuffle keeps going until at least this many pegs hold more than one color. */
  minimumMixedPegs: number;
  /** How many rings one peg can hold. */
  pegCapacity: number;
  pegCount: number;
  ringsPerColor: number;
  /** The fewest legal moves used to shuffle. */
  shuffleMoves: number;
}

/** The harder levels use more colors, more rings and less spare room on the pegs. */
export const SETUPS: Record<Difficulty, Setup> = {
  easy: {
    colorCount: 3,
    minimumMixedPegs: 2,
    pegCapacity: 4,
    pegCount: 4,
    ringsPerColor: 3,
    shuffleMoves: 14,
  },
  hard: {
    colorCount: 5,
    minimumMixedPegs: 5,
    pegCapacity: 4,
    pegCount: 6,
    ringsPerColor: 4,
    shuffleMoves: 60,
  },
  medium: {
    colorCount: 4,
    minimumMixedPegs: 4,
    pegCapacity: 5,
    pegCount: 5,
    ringsPerColor: 4,
    shuffleMoves: 36,
  },
};

/** Stops a shuffle that cannot reach the wanted mix. It never happens with the setups above. */
const MAXIMUM_SHUFFLE_MOVES = 2000;

export function canMove(pegs: readonly Peg[], move: Move, pegCapacity: number): boolean {
  const source = pegs[move.from];
  const target = pegs[move.to];
  if (!source || !target || move.from === move.to) return false;

  return source.length > 0 && target.length < pegCapacity;
}

export function legalMoves(pegs: readonly Peg[], pegCapacity: number): Move[] {
  const moves: Move[] = [];

  for (let from = 0; from < pegs.length; from++) {
    for (let to = 0; to < pegs.length; to++) {
      if (canMove(pegs, { from, to }, pegCapacity)) moves.push({ from, to });
    }
  }

  return moves;
}

/** Lifts the top ring off one peg and drops it on another. An illegal move changes nothing. */
export function moveRing(pegs: readonly Peg[], move: Move, pegCapacity: number): Peg[] {
  if (!canMove(pegs, move, pegCapacity)) return pegs.map((peg) => [...peg]);
  const next = pegs.map((peg) => [...peg]);
  const ring = (next[move.from] as Peg).pop() as RingColor;
  (next[move.to] as Peg).push(ring);

  return next;
}

/** Every color on its own peg, and every other peg empty. */
export function solvedPegs(setup: Setup): Peg[] {
  return Array.from({ length: setup.pegCount }, (_, pegIndex) =>
    pegIndex < setup.colorCount
      ? Array.from({ length: setup.ringsPerColor }, () => RING_COLORS[pegIndex] as RingColor)
      : []
  );
}

const isSingleColor = (peg: Peg): boolean => peg.every((ring) => ring === peg[0]);

/**
 * Builds a puzzle by starting from the solved pegs and making random legal moves.
 * Every move can be taken back, so a way to solve the result always exists.
 * The result is never already solved, and it is always mixed up by at least the setup's minimum.
 */
export function createPuzzle(setup: Setup, random: () => number = Math.random): Peg[] {
  let pegs = solvedPegs(setup);
  let previous: Move | null = null;

  for (let step = 0; step < MAXIMUM_SHUFFLE_MOVES; step++) {
    const isMixedEnough = mixedPegCount(pegs) >= setup.minimumMixedPegs && !isSolved(pegs);
    if (step >= setup.shuffleMoves && isMixedEnough) break;
    const options = legalMoves(pegs, setup.pegCapacity);

    const forwardOptions = options.filter(
      (option) => !(previous && option.from === previous.to && option.to === previous.from)
    );

    const candidates = forwardOptions.length > 0 ? forwardOptions : options;
    const chosen = candidates[Math.floor(random() * candidates.length)] as Move;
    pegs = moveRing(pegs, chosen, setup.pegCapacity);
    previous = chosen;
  }

  return pegs;
}

/** Every peg holds one color, and no color is split over two pegs. */
export function isSolved(pegs: readonly Peg[]): boolean {
  if (mixedPegCount(pegs) > 0) return false;
  const colorsInUse = pegs.filter((peg) => peg.length > 0).map((peg) => peg[0]);

  return new Set(colorsInUse).size === colorsInUse.length;
}

/** Pegs with more than one color on them. */
export function mixedPegCount(pegs: readonly Peg[]): number {
  return pegs.filter((peg) => !isSingleColor(peg)).length;
}

/** Pegs that are full of one color, with none of that color left anywhere else. */
export function sortedPegCount(pegs: readonly Peg[], setup: Setup): number {
  return pegs.filter(
    (peg) =>
      peg.length === setup.ringsPerColor &&
      isSingleColor(peg) &&
      pegs.every((other) => other === peg || !other.includes(peg[0] as RingColor))
  ).length;
}
