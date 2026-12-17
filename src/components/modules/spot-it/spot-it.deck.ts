import { drawIntegerFromSeed } from '@/libraries/utilities/seeded-random';

/**
 * A deck is built from a finite projective plane of prime order `order`. It has
 * `order² + order + 1` cards and as many symbols, every card has `order + 1` symbols, and any two
 * different cards have exactly one symbol in common. That one property is what the game is about.
 *
 * Only prime orders are supported, because the construction uses arithmetic modulo the order.
 */
export type Card = readonly number[];
export interface Deck {
  cards: readonly Card[];
  order: number;
  symbolCount: number;
}

/** The orders the game offers: three symbols, four, six and eight on a card. */
export const SUPPORTED_ORDERS = [2, 3, 5, 7] as const;

export const isPrime = (value: number): boolean => {
  if (value < 2 || !Number.isInteger(value)) return false;
  for (let divisor = 2; divisor * divisor <= value; divisor++) {
    if (value % divisor === 0) return false;
  }
  return true;
};

export const symbolsPerCard = (order: number): number => order + 1;
export const cardsInDeck = (order: number): number => order * order + order + 1;

/** Builds the cards of a deck. Symbols are numbered from 0. */
export function buildDeck(order: number): Deck {
  if (!isPrime(order)) throw new Error(`A deck needs a prime order, not ${order}`);
  const cards: number[][] = [];

  // The first card holds symbols 0 to order.
  cards.push(Array.from({ length: order + 1 }, (_, symbol) => symbol));

  // One group of cards for each of those symbols but the first: they all share symbol 0.
  for (let group = 0; group < order; group++) {
    cards.push([
      0,
      ...Array.from({ length: order }, (_, step) => order + 1 + group * order + step),
    ]);
  }

  // The remaining cards: one for each symbol 1 to order and each offset.
  for (let symbol = 1; symbol <= order; symbol++) {
    for (let offset = 0; offset < order; offset++) {
      cards.push([
        symbol,
        ...Array.from(
          { length: order },
          (_, group) => order + 1 + group * order + (((symbol - 1) * group + offset) % order)
        ),
      ]);
    }
  }
  return { cards, order, symbolCount: cardsInDeck(order) };
}

/** The symbols two cards share. In a valid deck this is always exactly one symbol. */
export const sharedSymbols = (first: Card, second: Card): number[] =>
  first.filter((symbol) => second.includes(symbol));

/**
 * The one symbol two different cards have in common. It throws if they have none or several, so an
 * invalid pair can never be put on the table.
 */
export function commonSymbol(first: Card, second: Card): number {
  const shared = sharedSymbols(first, second);
  if (shared.length !== 1) {
    throw new Error(`Cards must share exactly one symbol, these share ${shared.length}`);
  }
  return shared[0] as number;
}

/** A deck that has been checked. A smaller valid deck is always better than a bigger broken one. */
export function createDeck(order: number): Deck {
  const deck = buildDeck(order);
  const problems = deckProblems(deck);
  if (problems.length > 0) throw new Error(`Invalid deck: ${problems[0]}`);
  return deck;
}

/** What is wrong with a deck, in words. An empty list means the deck is valid. */
export function deckProblems(deck: Deck): string[] {
  const problems: string[] = [];
  if (deck.cards.length !== cardsInDeck(deck.order)) problems.push('wrong number of cards');
  deck.cards.forEach((card, index) => {
    if (card.length !== symbolsPerCard(deck.order))
      problems.push(`card ${index} has the wrong size`);
    if (new Set(card).size !== card.length) problems.push(`card ${index} repeats a symbol`);
    if (card.some((symbol) => symbol < 0 || symbol >= deck.symbolCount))
      problems.push(`card ${index} has an unknown symbol`);
  });
  for (let first = 0; first < deck.cards.length; first++) {
    for (let second = first + 1; second < deck.cards.length; second++) {
      const count = sharedSymbols(deck.cards[first] as Card, deck.cards[second] as Card).length;
      if (count !== 1) problems.push(`cards ${first} and ${second} share ${count} symbols`);
    }
  }
  return problems;
}

/** Draws a card number that is not one of the excluded ones. */
export function drawCard(
  deck: Deck,
  seed: number,
  excluded: readonly number[]
): { card: number; nextSeed: number } {
  let current = seed;
  for (;;) {
    const draw = drawIntegerFromSeed(current, 0, deck.cards.length);
    current = draw.nextSeed;
    if (!excluded.includes(draw.value)) return { card: draw.value, nextSeed: current };
  }
}
