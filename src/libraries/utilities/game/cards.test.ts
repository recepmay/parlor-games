import { describe, expect, it } from 'vitest';

import { type Card, compareCards, fullDeck, rankLabel } from './cards';

const card = (rank: Card['rank'], suit: Card['suit'] = 'spades'): Card => ({
  id: `${rank}-${suit}`,
  rank,
  suit,
});

describe('a deck of cards', () => {
  it('has 52 unique cards', () => {
    const deck = fullDeck();
    expect(deck).toHaveLength(52);
    expect(new Set(deck.map((otherCard) => otherCard.id)).size).toBe(52);
  });

  it('the higher rank wins and the ace is high', () => {
    expect(compareCards(card(14), card(13))).toBe('first');
    expect(compareCards(card(2), card(3))).toBe('second');
    expect(compareCards(card(11), card(10))).toBe('first');
  });

  it('equal ranks tie regardless of suit', () => {
    expect(compareCards(card(9, 'hearts'), card(9, 'clubs'))).toBe('tie');
  });

  it('writes the picture cards with a letter', () => {
    expect([10, 11, 12, 13, 14].map((rank) => rankLabel(rank as Card['rank']))).toEqual([
      '10',
      'J',
      'Q',
      'K',
      'A',
    ]);
  });
});
