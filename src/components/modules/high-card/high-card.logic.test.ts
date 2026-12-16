import { describe, expect, it } from 'vitest';

import {
  type Card,
  chooseCpuCard,
  compareCards,
  deal,
  fullDeck,
  HAND_SIZE,
} from './high-card.logic';

const card = (rank: Card['rank'], suit: Card['suit'] = 'spades'): Card => ({
  id: `${rank}-${suit}`,
  rank,
  suit,
});

describe('high card rules', () => {
  it('has 52 unique cards', () => {
    const deck = fullDeck();
    expect(deck).toHaveLength(52);
    expect(new Set(deck.map((otherCard) => otherCard.id)).size).toBe(52);
  });

  it('deals two hands of seven with no shared cards', () => {
    for (let index = 0; index < 50; index++) {
      const { cpu, you } = deal();
      expect(you).toHaveLength(HAND_SIZE);
      expect(cpu).toHaveLength(HAND_SIZE);
      expect(new Set([...you, ...cpu].map((otherCard) => otherCard.id)).size).toBe(HAND_SIZE * 2);
    }
  });

  it('the higher rank wins and the ace is high', () => {
    expect(compareCards(card(14), card(13))).toBe('first');
    expect(compareCards(card(2), card(3))).toBe('second');
    expect(compareCards(card(11), card(10))).toBe('first');
  });

  it('equal ranks tie regardless of suit', () => {
    expect(compareCards(card(9, 'hearts'), card(9, 'clubs'))).toBe('tie');
  });

  it('the CPU always plays a card from its own hand', () => {
    const hand = [card(3), card(8), card(12)];
    const yours = [card(5), card(9)];
    for (const difficulty of ['easy', 'medium', 'hard'] as const) {
      for (let index = 0; index < 30; index++)
        expect(hand).toContain(chooseCpuCard(hand, yours, difficulty));
    }
  });
});
