import { describe, expect, it } from 'vitest';

import {
  allMatched,
  createDeck,
  formatTime,
  pendingCards,
  resolvePair,
  revealCard,
  scoreFor,
  SETUPS,
  SYMBOLS,
} from './memory-match.logic';

describe('memory match deck', () => {
  it('has every symbol exactly twice and no more pairs than the level asks for', () => {
    for (const setup of Object.values(SETUPS)) {
      const deck = createDeck(setup);
      expect(deck).toHaveLength(setup.pairs * 2);
      const counts = new Map<string, number>();
      deck.forEach((card) => counts.set(card.symbol, (counts.get(card.symbol) ?? 0) + 1));
      expect([...counts.values()].every((count) => count === 2)).toBe(true);
    }
  });

  it('fits every level into full rows and has enough distinct symbols', () => {
    for (const setup of Object.values(SETUPS)) {
      expect((setup.pairs * 2) % setup.columns).toBe(0);
      expect(setup.pairs).toBeLessThanOrEqual(SYMBOLS.length);
    }
    expect(new Set(SYMBOLS).size).toBe(SYMBOLS.length);
  });

  it('starts with every card face down', () => {
    expect(createDeck(SETUPS.easy).every((card) => !card.revealed && !card.matched)).toBe(true);
  });
});

describe('memory match turns', () => {
  const deck = createDeck(SETUPS.easy);
  const first = deck[0]!;
  const partner = deck.find((card) => card.id !== first.id && card.pairId === first.pairId)!;
  const stranger = deck.find((card) => card.pairId !== first.pairId)!;

  it('reveals at most two cards at a time', () => {
    let cards = revealCard(deck, first.id);
    cards = revealCard(cards, stranger.id);
    cards = revealCard(cards, partner.id);

    expect(pendingCards(cards)).toHaveLength(2);
  });

  it('ignores a card that is already face up', () => {
    const cards = revealCard(revealCard(deck, first.id), first.id);

    expect(pendingCards(cards)).toHaveLength(1);
  });

  it('keeps a matching pair face up', () => {
    const cards = revealCard(revealCard(deck, first.id), partner.id);
    const resolved = resolvePair(cards);

    expect(resolved.matched).toBe(true);
    expect(resolved.cards.filter((card) => card.matched)).toHaveLength(2);
    expect(pendingCards(resolved.cards)).toHaveLength(0);
  });

  it('turns a mismatched pair back over', () => {
    const cards = revealCard(revealCard(deck, first.id), stranger.id);
    const resolved = resolvePair(cards);

    expect(resolved.matched).toBe(false);
    expect(resolved.cards.every((card) => !card.revealed && !card.matched)).toBe(true);
  });

  it('knows when every pair has been found', () => {
    expect(allMatched(deck)).toBe(false);
    expect(allMatched(deck.map((card) => ({ ...card, matched: true })))).toBe(true);
  });
});

describe('memory match scoring and time', () => {
  it('rewards matches, penalises misses and never goes below zero', () => {
    expect(scoreFor(3, 0)).toBe(300);
    expect(scoreFor(3, 4)).toBe(260);
    expect(scoreFor(0, 5)).toBe(0);
  });

  it('formats elapsed seconds as minutes and seconds', () => {
    expect(formatTime(0)).toBe('0:00');
    expect(formatTime(75)).toBe('1:15');
  });
});
