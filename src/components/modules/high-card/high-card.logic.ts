import type { Difficulty } from '@/types/game';

import { pick, shuffle } from '@/libraries/utilities/random';

export const SUITS = ['spades', 'hearts', 'diamonds', 'clubs'] as const;
/** 2–10, then 11 = jack, 12 = queen, 13 = king, 14 = ace (ace is high). */
export type Rank = 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14;

export type Suit = (typeof SUITS)[number];
export const RANKS: readonly Rank[] = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];

export interface Card {
  id: string;
  rank: Rank;
  suit: Suit;
}

export const HAND_SIZE = 7;

export const fullDeck = (): Card[] =>
  SUITS.flatMap((suit) => RANKS.map((rank) => ({ id: `${rank}-${suit}`, rank, suit })));

/** Only rank matters; suits never break ties. */
export function compareCards(firstCard: Card, secondCard: Card): 'first' | 'second' | 'tie' {
  if (firstCard.rank === secondCard.rank) return 'tie';
  return firstCard.rank > secondCard.rank ? 'first' : 'second';
}

/** Deals two distinct hands from one shuffled 52-card deck. */
export function deal(handSize = HAND_SIZE): { cpu: Card[]; you: Card[] } {
  const deck = shuffle(fullDeck());
  return { cpu: deck.slice(handSize, handSize * 2), you: deck.slice(0, handSize) };
}

export const sortHand = (hand: readonly Card[]): Card[] =>
  [...hand].sort((firstCard, secondCard) => firstCard.rank - secondCard.rank);

/**
 * CPU card choice. It never sees your pick, only the cards you still hold.
 *  - easy: leads with its strongest card (wasteful)
 *  - medium: random
 *  - hard: aims at one of your remaining cards and plays the cheapest card that beats it
 */
export function chooseCpuCard(
  hand: readonly Card[],
  yourRemaining: readonly Card[],
  difficulty: Difficulty
): Card {
  const sorted = sortHand(hand);
  if (difficulty === 'easy') return sorted[sorted.length - 1] as Card;
  if (difficulty === 'medium') return pick(hand);
  const target = pick(yourRemaining);
  return sorted.find((card) => card.rank > target.rank) ?? (sorted[0] as Card);
}
