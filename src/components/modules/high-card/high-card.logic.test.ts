import { describe, expect, it } from 'vitest';

import { type Card } from '@/libraries/utilities/game/cards';

import { chooseCpuCard, deal, HAND_SIZE } from './high-card.logic';

const card = (rank: Card['rank'], suit: Card['suit'] = 'spades'): Card => ({
  id: `${rank}-${suit}`,
  rank,
  suit,
});

describe('high card rules', () => {
  it('deals two hands of seven with no shared cards', () => {
    for (let index = 0; index < 50; index++) {
      const { cpu, you } = deal();
      expect(you).toHaveLength(HAND_SIZE);
      expect(cpu).toHaveLength(HAND_SIZE);
      expect(new Set([...you, ...cpu].map((otherCard) => otherCard.id)).size).toBe(HAND_SIZE * 2);
    }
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
