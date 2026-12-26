import { describe, expect, it } from 'vitest';

import ui from '@/locales/en/ui.json';

import { cardsInDeck, SUPPORTED_ORDERS } from './symbol-snap.deck';
import { DECK_SYMBOLS, symbolFor, SYMBOLS } from './symbol-snap.symbols';

describe('the symbol library', () => {
  it('has a picture for every symbol of the biggest deck', () => {
    expect(SYMBOLS).toHaveLength(cardsInDeck(Math.max(...SUPPORTED_ORDERS)));
    expect(DECK_SYMBOLS).toHaveLength(SYMBOLS.length);
  });

  it('gives every symbol its own id, icon and spoken name', () => {
    const names = SYMBOLS.map((symbol) => symbol.nameKey);

    expect(new Set(SYMBOLS.map((symbol) => symbol.id)).size).toBe(SYMBOLS.length);
    expect(new Set(SYMBOLS.map((symbol) => symbol.icon)).size).toBe(SYMBOLS.length);
    expect(new Set(names).size).toBe(names.length);
  });

  it('has a translated name for every symbol, and different symbols have different names', () => {
    const translated = ui.play.symbolSnap.symbols as Record<string, string>;
    const spoken = SYMBOLS.map((symbol) => translated[symbol.id]);

    expect(spoken.every((name) => typeof name === 'string' && name.length > 0)).toBe(true);
    expect(new Set(spoken).size).toBe(SYMBOLS.length);
  });

  it('puts every kind of picture in even the smallest deck', () => {
    const smallest = DECK_SYMBOLS.slice(0, cardsInDeck(2));

    expect(new Set(smallest.map((symbol) => symbol.group)).size).toBe(6);
  });

  it('draws the same symbol for the same number', () => {
    expect(symbolFor(3)).toBe(symbolFor(3));
    expect(symbolFor(0).id).toBe(DECK_SYMBOLS[0]?.id);
  });
});
