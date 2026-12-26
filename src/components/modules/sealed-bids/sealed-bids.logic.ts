import type { Difficulty } from '@/types/game';

import { gaussian, randomBetween, sample, shuffle } from '@/libraries/utilities/game/random';

import {
  BID_CAP,
  type ItemDef,
  type ItemId,
  ITEMS,
  type Tier,
  VALUE_SPREAD,
} from './sealed-bids.items';

export const STARTING_CHIPS = 150;
export const LOT_COUNT = 6;

export type Condition = 'good' | 'pristine' | 'worn';

/** One item on the table, with its true value fixed for the match. */
export interface Lot {
  art: string;
  /** A visible clue: worn items sell for less than the typical price, pristine ones for more. */
  condition: Condition;
  id: ItemId;
  tier: Tier;
  /** What it is really worth in coins. Hidden until the round is decided. */
  value: number;
}

export interface RoundResult {
  cpuBid: number;
  lot: Lot;
  winner: 'cpu' | 'none' | 'you';
  youBid: number;
}

export interface Standing {
  cpuChips: number;
  cpuHaul: number;
  youChips: number;
  /** Combined true value of the items each side has won. */
  youHaul: number;
}

export const initialStanding = (): Standing => ({
  cpuChips: STARTING_CHIPS,
  cpuHaul: 0,
  youChips: STARTING_CHIPS,
  youHaul: 0,
});

/** What a side is worth right now: coins in hand plus the value of what it has won. */
export const worth = (chips: number, haul: number): number => chips + haul;

export function conditionFor(value: number, base: number): Condition {
  const ratio = value / base;
  if (ratio < 0.93) return 'worn';
  if (ratio > 1.07) return 'pristine';

  return 'good';
}

function makeLot(def: ItemDef): Lot {
  const value = Math.max(
    1,
    Math.round(def.base * randomBetween(1 - VALUE_SPREAD, 1 + VALUE_SPREAD))
  );

  return {
    art: def.art,
    condition: conditionFor(value, def.base),
    id: def.id,
    tier: def.tier,
    value,
  };
}

const ofTier = (tier: Tier) => ITEMS.filter((item) => item.tier === tier);

/** Six lots: one junk, one small, two fine, one rare, and one extra small or fine. All different. */
export function buildLots(): Lot[] {
  const chosen: ItemDef[] = [
    ...sample(ofTier('junk'), 1),
    ...sample(ofTier('small'), 1),
    ...sample(ofTier('fine'), 2),
    ...sample(ofTier('rare'), 1),
  ];

  const extras = [...ofTier('small'), ...ofTier('fine')].filter((item) => !chosen.includes(item));
  chosen.push(...sample(extras, LOT_COUNT - chosen.length));

  return shuffle(chosen).map(makeLot);
}

/** The most you may bid on a lot: your chips, or the tier's ceiling if that is lower. */
export const maxBid = (chips: number, tier: Tier): number => Math.min(chips, BID_CAP[tier]);

export const isValidBid = (bid: number, chips: number, tier: Tier): boolean =>
  Number.isInteger(bid) && bid >= 0 && bid <= maxBid(chips, tier);

/** Whoever ends up worth more wins. */
export function judgeMatch(standing: Standing): 'draw' | 'lose' | 'win' {
  const you = worth(standing.youChips, standing.youHaul);
  const cpu = worth(standing.cpuChips, standing.cpuHaul);

  return you === cpu ? 'draw' : you > cpu ? 'win' : 'lose';
}

/**
 * First-price sealed bids: the higher bid wins the item and pays what it bid.
 * The loser keeps their coins. On a tie nobody buys it.
 */
export function resolveRound(
  standing: Standing,
  lot: Lot,
  youBid: number,
  cpuBid: number
): { result: RoundResult; standing: Standing } {
  const winner = youBid > cpuBid ? 'you' : youBid < cpuBid ? 'cpu' : 'none';
  const next: Standing = { ...standing };

  if (winner === 'you') {
    next.youChips -= youBid;
    next.youHaul += lot.value;
  } else if (winner === 'cpu') {
    next.cpuChips -= cpuBid;
    next.cpuHaul += lot.value;
  }

  return { result: { cpuBid, lot, winner, youBid }, standing: next };
}

/** How far off the CPU's valuation can be, as a share of the true value. */
const ESTIMATE_NOISE: Record<Difficulty, number> = { easy: 0.35, hard: 0.1, medium: 0.2 };

/** Share of its estimate the CPU is willing to pay. Below 1 leaves room for profit. */
const SHADE: Record<Difficulty, number> = { easy: 1, hard: 0.78, medium: 0.85 };

/**
 * The CPU judges the item by eye (true value plus noise), then bids a share of that estimate.
 * Easy CPUs are sloppy and overpay; hard ones are accurate and keep a margin.
 */
export function cpuBid(chips: number, lot: Lot, difficulty: Difficulty): number {
  const estimate = lot.value * (1 + gaussian(0, ESTIMATE_NOISE[difficulty]));
  const bid = Math.round(estimate * SHADE[difficulty]);

  return Math.max(0, Math.min(maxBid(chips, lot.tier), bid));
}
