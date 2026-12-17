import { describe, expect, it } from 'vitest';

import type { Card, Rank, Suit } from '@/components/modules/high-card/high-card.logic';

import {
  countRemaining,
  createGame,
  isSoloWin,
  judgeGuess,
  LOCAL_GUESSES_PER_PLAYER,
  makeGuess,
  POINTS_PER_CORRECT_GUESS,
  shuffledDeck,
  SOLO_LIVES,
  SOLO_MAX_GUESSES,
  streakBonus,
  winnerOf,
} from './higher-or-lower.logic';

const card = (rank: Rank, suit: Suit = 'spades'): Card => ({ id: `${rank}-${suit}`, rank, suit });

/** A deck that deals the given ranks in order: the first rank is the opening card. */
const deckOf = (...ranks: Rank[]): Card[] =>
  ranks
    .map((rank, index) =>
      card(rank, (['spades', 'hearts', 'diamonds', 'clubs'] as const)[index % 4])
    )
    .reverse();

describe('judgeGuess', () => {
  it('rewards the right call, punishes the wrong one and pushes on equal ranks', () => {
    expect(judgeGuess('higher', card(5), card(9))).toBe('correct');
    expect(judgeGuess('higher', card(9), card(5))).toBe('wrong');
    expect(judgeGuess('lower', card(9), card(5))).toBe('correct');
    expect(judgeGuess('lower', card(5), card(9))).toBe('wrong');
    expect(judgeGuess('higher', card(7, 'hearts'), card(7, 'clubs'))).toBe('push');
    expect(judgeGuess('lower', card(7, 'hearts'), card(7, 'clubs'))).toBe('push');
  });

  it('treats the ace as the highest card', () => {
    expect(judgeGuess('higher', card(13), card(14))).toBe('correct');
  });
});

describe('createGame', () => {
  it('opens with one card face up and the rest of the deck behind it', () => {
    const state = createGame('solo');

    expect(state.deck).toHaveLength(51);
    expect(state.phase).toBe('guessing');
    expect(state.lives).toBe(SOLO_LIVES);
    expect(new Set([...state.deck, state.current].map((entry) => entry.id)).size).toBe(52);
  });

  it('shuffles: two decks almost never come out in the same order', () => {
    const orders = new Set(
      Array.from({ length: 5 }, () =>
        shuffledDeck()
          .map((entry) => entry.id)
          .join()
      )
    );

    expect(orders.size).toBeGreaterThan(1);
  });
});

describe('solo play', () => {
  it('scores 10 for a right guess and adds a growing streak bonus', () => {
    let state = createGame('solo', deckOf(2, 5, 8, 11, 14));
    state = makeGuess(state, 'higher');
    expect(state.score).toBe(POINTS_PER_CORRECT_GUESS);

    state = makeGuess(state, 'higher');
    expect(state.score).toBe(POINTS_PER_CORRECT_GUESS * 2 + streakBonus(2));
    expect(state.streaks[1]).toBe(2);
  });

  it('loses a life and the streak on a wrong guess, and keeps the best streak', () => {
    let state = createGame('solo', deckOf(2, 5, 8, 3, 14));
    state = makeGuess(state, 'higher');
    state = makeGuess(state, 'higher');
    state = makeGuess(state, 'higher');

    expect(state.lives).toBe(SOLO_LIVES - 1);
    expect(state.streaks[1]).toBe(0);
    expect(state.bestStreaks[1]).toBe(2);
  });

  it('leaves lives, streak and score alone on a push', () => {
    let state = createGame('solo', deckOf(2, 5, 5, 9));
    state = makeGuess(state, 'higher');
    const afterCorrect = state;
    state = makeGuess(state, 'higher');

    expect(state.history.at(-1)?.outcome).toBe('push');
    expect(state.lives).toBe(afterCorrect.lives);
    expect(state.score).toBe(afterCorrect.score);
    expect(state.streaks[1]).toBe(afterCorrect.streaks[1]);
    expect(state.guessCounts[1]).toBe(2);
  });

  it('ends when the last life is gone', () => {
    let state = createGame('solo', deckOf(10, 8, 6, 4, 2));
    for (let guess = 0; guess < SOLO_LIVES; guess++) state = makeGuess(state, 'higher');

    expect(state.phase).toBe('finished');
  });

  it('ends after the maximum number of guesses even without mistakes', () => {
    const ranks: Rank[] = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];
    let state = createGame('solo', deckOf(...ranks, ...ranks));
    state = { ...state, guessCounts: { 1: SOLO_MAX_GUESSES - 1, 2: 0 } };
    state = makeGuess(state, 'higher');

    expect(state.phase).toBe('finished');
  });

  it('counts a win from a streak of five', () => {
    let state = createGame('solo', deckOf(2, 3, 4, 5, 6, 7));
    for (let guess = 0; guess < 5; guess++) state = makeGuess(state, 'higher');

    expect(isSoloWin(state)).toBe(true);
    expect(isSoloWin(createGame('solo'))).toBe(false);
  });

  it('ignores guesses once the game is finished', () => {
    const finished = { ...createGame('solo'), phase: 'finished' as const };

    expect(makeGuess(finished, 'higher')).toBe(finished);
  });

  it('puts a fresh shuffled deck in play when the old one runs out, without repeating the card in play', () => {
    const state = createGame('solo', deckOf(6, 9));
    const next = makeGuess(state, 'higher');
    const afterRefill = makeGuess(next, 'higher');

    expect(afterRefill.current.id).not.toBe(next.current.id);
    expect(afterRefill.deck).toHaveLength(50);
  });
});

describe('local play', () => {
  it('alternates players and counts correct guesses for each', () => {
    let state = createGame('local', deckOf(5, 9, 3, 8));
    expect(state.player).toBe(1);

    state = makeGuess(state, 'higher');
    expect(state.player).toBe(2);
    state = makeGuess(state, 'lower');
    state = makeGuess(state, 'lower');

    expect(state.correctCounts).toEqual({ 1: 1, 2: 1 });
    expect(state.guessCounts).toEqual({ 1: 2, 2: 1 });
  });

  it('never costs a life', () => {
    let state = createGame('local', deckOf(9, 2, 9, 2));
    state = makeGuess(state, 'higher');

    expect(state.lives).toBe(SOLO_LIVES);
  });

  it('finishes when both players have had their guesses, and names the winner or a draw', () => {
    let state = createGame('local');
    for (let guess = 0; guess < LOCAL_GUESSES_PER_PLAYER * 2; guess++) {
      expect(state.phase).toBe('guessing');
      state = makeGuess(state, 'higher');
    }

    expect(state.phase).toBe('finished');
    expect(state.guessCounts).toEqual({ 1: LOCAL_GUESSES_PER_PLAYER, 2: LOCAL_GUESSES_PER_PLAYER });
    expect(winnerOf({ ...state, correctCounts: { 1: 5, 2: 3 } })).toBe(1);
    expect(winnerOf({ ...state, correctCounts: { 1: 2, 2: 6 } })).toBe(2);
    expect(winnerOf({ ...state, correctCounts: { 1: 4, 2: 4 } })).toBeNull();
  });
});

describe('countRemaining', () => {
  it('counts the cards still to come that are higher, lower or equal', () => {
    const state = createGame('solo', deckOf(8, 2, 8, 14, 9));

    expect(countRemaining(state)).toEqual({ equal: 1, higher: 2, lower: 1 });
  });

  it('adds up to the cards left in the deck', () => {
    const counts = countRemaining(createGame('solo'));

    expect(counts.equal + counts.higher + counts.lower).toBe(51);
  });
});

describe('streakBonus', () => {
  it('starts with the second right guess in a row and stops growing at the cap', () => {
    expect([0, 1, 2, 3, 6, 7, 12].map(streakBonus)).toEqual([0, 0, 5, 10, 25, 25, 25]);
  });
});
