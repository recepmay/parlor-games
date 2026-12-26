import type { Difficulty } from '@/types/game';

import { type Card, fullDeck } from '@/libraries/utilities/game/cards';
import { pick, shuffle } from '@/libraries/utilities/game/random';

export const HAND_SIZE = 7;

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
