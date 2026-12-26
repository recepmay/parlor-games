const SUITS = ['spades', 'hearts', 'diamonds', 'clubs'] as const;

/** 2–10, then 11 = jack, 12 = queen, 13 = king, 14 = ace (ace is high). */
export type Rank = 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14;

export type Suit = (typeof SUITS)[number];
const RANKS: readonly Rank[] = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];

export interface Card {
  id: string;
  rank: Rank;
  suit: Suit;
}

export const fullDeck = (): Card[] =>
  SUITS.flatMap((suit) => RANKS.map((rank) => ({ id: `${rank}-${suit}`, rank, suit })));

/** Only rank matters; suits never break ties. */
export function compareCards(firstCard: Card, secondCard: Card): 'first' | 'second' | 'tie' {
  if (firstCard.rank === secondCard.rank) return 'tie';

  return firstCard.rank > secondCard.rank ? 'first' : 'second';
}

const FACE_LETTERS: Partial<Record<Rank, string>> = { 11: 'J', 12: 'Q', 13: 'K', 14: 'A' };

/** What is printed in the corner of a card. */
export const rankLabel = (rank: Rank): string => FACE_LETTERS[rank] ?? String(rank);
