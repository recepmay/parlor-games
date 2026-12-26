import { describe, expect, it } from 'vitest';

import { isPrime } from '@/libraries/utilities/data/numbers';

import {
  buildDeck,
  cardsInDeck,
  commonSymbol,
  createDeck,
  deckProblems,
  drawCard,
  sharedSymbols,
  SUPPORTED_ORDERS,
  symbolsPerCard,
} from './symbol-snap.deck';

describe.each(SUPPORTED_ORDERS)('a deck of order %i', (order) => {
  const deck = buildDeck(order);

  it('has the right number of cards, each with the right number of symbols', () => {
    expect(deck.cards).toHaveLength(order * order + order + 1);
    for (const card of deck.cards) expect(card).toHaveLength(order + 1);
    expect(deck.symbolCount).toBe(order * order + order + 1);
  });

  it('never repeats a symbol on a card, and only uses symbols that exist', () => {
    for (const card of deck.cards) {
      expect(new Set(card).size).toBe(card.length);

      for (const symbol of card) {
        expect(symbol).toBeGreaterThanOrEqual(0);
        expect(symbol).toBeLessThan(deck.symbolCount);
      }
    }
  });

  it('gives every pair of different cards exactly one symbol in common', () => {
    for (let first = 0; first < deck.cards.length; first++) {
      for (let second = first + 1; second < deck.cards.length; second++) {
        expect(sharedSymbols(deck.cards[first] ?? [], deck.cards[second] ?? [])).toHaveLength(1);
      }
    }
  });

  it('puts every symbol on exactly order + 1 cards', () => {
    for (let symbol = 0; symbol < deck.symbolCount; symbol++) {
      expect(deck.cards.filter((card) => card.includes(symbol))).toHaveLength(order + 1);
    }
  });

  it('has no duplicate cards', () => {
    const asText = deck.cards.map((card) => [...card].sort((one, other) => one - other).join(','));

    expect(new Set(asText).size).toBe(deck.cards.length);
  });

  it('is reported valid by the checker, and by createDeck', () => {
    expect(deckProblems(deck)).toEqual([]);
    expect(createDeck(order).cards).toEqual(deck.cards);
  });
});

describe('the sizes a player can choose', () => {
  it('are three, four, six and eight symbols on a card', () => {
    expect(SUPPORTED_ORDERS.map(symbolsPerCard)).toEqual([3, 4, 6, 8]);
    expect(SUPPORTED_ORDERS.map(cardsInDeck)).toEqual([7, 13, 31, 57]);
  });
});

describe('commonSymbol', () => {
  const deck = createDeck(3);

  it('finds the one symbol two cards share, for every pair', () => {
    for (let first = 0; first < deck.cards.length; first++) {
      for (let second = 0; second < deck.cards.length; second++) {
        if (first === second) continue;
        const symbol = commonSymbol(deck.cards[first] ?? [], deck.cards[second] ?? []);
        expect(deck.cards[first]).toContain(symbol);
        expect(deck.cards[second]).toContain(symbol);
      }
    }
  });

  it('refuses a pair that shares nothing, or more than one symbol, instead of showing it', () => {
    expect(() => commonSymbol([1, 2, 3], [4, 5, 6])).toThrow();
    expect(() => commonSymbol([1, 2, 3], [2, 3, 4])).toThrow();
  });
});

describe('deckProblems', () => {
  it('spots a broken deck', () => {
    const deck = buildDeck(3);
    const broken = { ...deck, cards: [[0, 1, 2, 3], ...deck.cards.slice(2)] };

    expect(deckProblems(broken).length).toBeGreaterThan(0);
  });

  it('spots a repeated symbol on a card', () => {
    const deck = buildDeck(2);
    const broken = { ...deck, cards: [[0, 0, 1], ...deck.cards.slice(1)] };

    expect(deckProblems(broken).some((problem) => problem.includes('repeats'))).toBe(true);
  });
});

describe('buildDeck', () => {
  it('only accepts prime orders, since the construction needs them', () => {
    expect(() => buildDeck(4)).toThrow();
    expect(() => buildDeck(6)).toThrow();
    expect(() => buildDeck(1)).toThrow();
    expect([2, 3, 5, 7, 11].every(isPrime)).toBe(true);
    expect([0, 1, 4, 9, 15].some(isPrime)).toBe(false);
  });
});

describe('drawCard', () => {
  const deck = createDeck(2);

  it('draws a card that is not excluded, the same way for the same seed', () => {
    for (let seed = 1; seed < 50; seed++) {
      const draw = drawCard(deck, seed, [0, 1, 2]);

      expect([0, 1, 2]).not.toContain(draw.card);
      expect(draw).toEqual(drawCard(deck, seed, [0, 1, 2]));
    }
  });
});
