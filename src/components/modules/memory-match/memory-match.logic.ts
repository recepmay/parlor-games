import type { Difficulty } from '@/types/game';

import { shuffle } from '@/libraries/utilities/random';

export interface Card {
  /** Stable position on the board. */
  id: number;
  matched: boolean;
  /** Which pair this card belongs to. */
  pairId: number;
  revealed: boolean;
  symbol: string;
}

export interface Setup {
  columns: number;
  pairs: number;
}

export const SETUPS: Record<Difficulty, Setup> = {
  easy: { columns: 4, pairs: 6 },
  hard: { columns: 6, pairs: 12 },
  medium: { columns: 4, pairs: 8 },
};

export const SYMBOLS: readonly string[] = [
  '🐶',
  '🐱',
  '🦊',
  '🐼',
  '🐸',
  '🦁',
  '🐙',
  '🦋',
  '🍎',
  '🍋',
  '🍇',
  '🍓',
  '⚽',
  '🎈',
  '🚀',
  '🌵',
];

/** Points for a clean match, and what a wrong pair costs. The score never drops below zero. */
const MATCH_POINTS = 100;
const MISMATCH_PENALTY = 10;

export function allMatched(cards: readonly Card[]): boolean {
  return cards.length > 0 && cards.every((card) => card.matched);
}

export function createDeck(setup: Setup): Card[] {
  const symbols = shuffle(SYMBOLS).slice(0, setup.pairs);
  const faces = symbols.flatMap((symbol, pairId) => [
    { pairId, symbol },
    { pairId, symbol },
  ]);
  return shuffle(faces).map((face, id) => ({ ...face, id, matched: false, revealed: false }));
}

export function formatTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${String(seconds % 60).padStart(2, '0')}`;
}

/** The cards currently face up and not yet matched: zero, one or two. */
export function pendingCards(cards: readonly Card[]): Card[] {
  return cards.filter((card) => card.revealed && !card.matched);
}

/** Resolve a revealed pair: keep a match face up, turn a mismatch back over. */
export function resolvePair(cards: readonly Card[]): { cards: Card[]; matched: boolean } {
  const pair = pendingCards(cards);
  if (pair.length !== 2) return { cards: [...cards], matched: false };
  const matched = (pair[0] as Card).pairId === (pair[1] as Card).pairId;
  return {
    cards: cards.map((card) =>
      pair.some((open) => open.id === card.id) ? { ...card, matched, revealed: matched } : card
    ),
    matched,
  };
}

/** Turn a card over. Matched, already-open or third cards are ignored. */
export function revealCard(cards: readonly Card[], id: number): Card[] {
  const target = cards.find((card) => card.id === id);
  if (!target || target.matched || target.revealed || pendingCards(cards).length >= 2) {
    return [...cards];
  }
  return cards.map((card) => (card.id === id ? { ...card, revealed: true } : card));
}

export function scoreFor(matches: number, mismatches: number): number {
  return Math.max(0, matches * MATCH_POINTS - mismatches * MISMATCH_PENALTY);
}
