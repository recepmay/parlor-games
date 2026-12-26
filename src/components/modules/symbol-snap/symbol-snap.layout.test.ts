import { describe, expect, it } from 'vitest';

import { createDeck, SUPPORTED_ORDERS } from './symbol-snap.deck';
import { layoutCard } from './symbol-snap.layout';

describe.each(SUPPORTED_ORDERS)('laying out the cards of order %i', (order) => {
  const deck = createDeck(order);

  const layouts = deck.cards.map((card, index) => ({
    card,
    placements: layoutCard(card, index * 7919 + 13),
  }));

  it('puts every symbol of a card on it exactly once', () => {
    for (const { card, placements } of layouts) {
      expect(placements.map((placement) => placement.symbol)).toEqual([...card]);
    }
  });

  it('keeps every symbol completely inside the circle of the card', () => {
    for (const { placements } of layouts) {
      for (const placement of placements) {
        expect(Math.hypot(placement.x, placement.y) + placement.radius).toBeLessThanOrEqual(1);
      }
    }
  });

  it('keeps symbols from overlapping', () => {
    for (const { placements } of layouts) {
      for (let first = 0; first < placements.length; first++) {
        for (let second = first + 1; second < placements.length; second++) {
          const one = placements[first];
          const other = placements[second];
          if (!one || !other) continue;
          expect(Math.hypot(one.x - other.x, one.y - other.y)).toBeGreaterThanOrEqual(
            one.radius + other.radius
          );
        }
      }
    }
  });

  it('makes symbols big enough to tap', () => {
    for (const { placements } of layouts) {
      for (const placement of placements) expect(placement.radius).toBeGreaterThan(0.14);
    }
  });

  it('varies size and rotation, and spreads symbols out', () => {
    const sample = layouts[0]?.placements ?? [];

    expect(new Set(sample.map((placement) => placement.radius.toFixed(3))).size).toBeGreaterThan(1);
    expect(new Set(sample.map((placement) => placement.rotation)).size).toBeGreaterThan(1);

    for (const placement of sample) {
      expect(placement.rotation).toBeGreaterThanOrEqual(0);
      expect(placement.rotation).toBeLessThan(360);
    }
  });
});

describe('layoutCard', () => {
  it('is the same for the same card and seed, and different for another seed', () => {
    const card = [3, 9, 14, 20];

    expect(layoutCard(card, 5)).toEqual(layoutCard(card, 5));
    expect(layoutCard(card, 5)).not.toEqual(layoutCard(card, 6));
  });
});
