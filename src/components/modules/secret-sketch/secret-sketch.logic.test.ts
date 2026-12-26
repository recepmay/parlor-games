import { describe, expect, it } from 'vitest';

import {
  createSecretSketch,
  currentWord,
  drawerOf,
  expireRound,
  guesserOf,
  isCorrectGuess,
  nextRound,
  pointsForGuess,
  ROUNDS,
  SECONDS_BY_DIFFICULTY,
  type SecretSketchState,
  showWord,
  startDrawing,
  submitGuess,
  winnerOf,
} from './secret-sketch.logic';

const WORDS = ['horse', 'castle', 'sun', 'rocket'];

const drawing = (): SecretSketchState =>
  startDrawing(showWord(createSecretSketch(WORDS, 'medium')));

describe('roles', () => {
  it('alternates the drawer every round', () => {
    expect([0, 1, 2, 3].map(drawerOf)).toEqual([1, 2, 1, 2]);
    expect([0, 1, 2, 3].map(guesserOf)).toEqual([2, 1, 2, 1]);
  });

  it('gives each player the same number of turns to draw', () => {
    const drawers = Array.from({ length: ROUNDS }, (_, round) => drawerOf(round));

    expect(drawers.filter((player) => player === 1)).toHaveLength(ROUNDS / 2);
  });
});

describe('isCorrectGuess', () => {
  it('ignores case, spaces, punctuation and accents', () => {
    expect(isCorrectGuess('  HoRsE! ', 'horse')).toBe(true);
    expect(isCorrectGuess('ice cream', 'ice-cream')).toBe(true);
  });

  it('accepts a plural of the word and the singular of a plural word', () => {
    expect(isCorrectGuess('horses', 'horse')).toBe(true);
    expect(isCorrectGuess('glass', 'glasses')).toBe(false);
    expect(isCorrectGuess('shoe', 'shoes')).toBe(true);
  });

  it('rejects other words, close spellings and empty guesses', () => {
    expect(isCorrectGuess('house', 'horse')).toBe(false);
    expect(isCorrectGuess('', 'horse')).toBe(false);
    expect(isCorrectGuess('hors', 'horse')).toBe(false);
  });
});

describe('pointsForGuess', () => {
  it('pays the guesser more for a faster guess', () => {
    const early = pointsForGuess(58, 60).guesserPoints;
    const late = pointsForGuess(5, 60).guesserPoints;

    expect(early).toBe(4);
    expect(late).toBe(2);
  });

  it('always pays the drawer one point and never less than two to the guesser', () => {
    expect(pointsForGuess(1, 60)).toEqual({ drawerPoints: 1, guesserPoints: 2 });
  });

  it('gives easier difficulties more time', () => {
    expect(SECONDS_BY_DIFFICULTY.easy).toBeGreaterThan(SECONDS_BY_DIFFICULTY.medium);
    expect(SECONDS_BY_DIFFICULTY.medium).toBeGreaterThan(SECONDS_BY_DIFFICULTY.hard);
  });
});

describe('a match', () => {
  it('needs enough words for every round', () => {
    expect(() => createSecretSketch(['one', 'two'], 'easy')).toThrow();
  });

  it('only shows the word and starts drawing in the right order', () => {
    const fresh = createSecretSketch(WORDS, 'medium');

    expect(startDrawing(fresh)).toBe(fresh);
    expect(showWord(fresh).phase).toBe('reveal');
    expect(startDrawing(showWord(fresh)).phase).toBe('drawing');
  });

  it('records a wrong guess without ending the round', () => {
    const { outcome, state } = submitGuess(drawing(), 'house', 40);

    expect(outcome).toBe('wrong');
    expect(state.phase).toBe('drawing');
    expect(state.guesses).toEqual(['house']);
  });

  it('scores a right guess for both players and ends the round', () => {
    const { outcome, state } = submitGuess(drawing(), 'Horse', 60);

    expect(outcome).toBe('correct');
    expect(state.phase).toBe('roundOver');
    expect(state.scores).toEqual({ 1: 1, 2: 4 });
    expect(state.roundSummary).toEqual({
      drawerPoints: 1,
      guesserPoints: 4,
      isGuessed: true,
      word: 'horse',
    });
  });

  it('ignores guesses outside the drawing phase and blank guesses', () => {
    const fresh = createSecretSketch(WORDS, 'medium');

    expect(submitGuess(fresh, 'horse', 30).outcome).toBe('ignored');
    expect(submitGuess(drawing(), '   ', 30).outcome).toBe('ignored');
  });

  it('scores nothing when the time runs out', () => {
    const state = expireRound(drawing());

    expect(state.phase).toBe('roundOver');
    expect(state.scores).toEqual({ 1: 0, 2: 0 });
    expect(state.roundSummary).toEqual({
      drawerPoints: 0,
      guesserPoints: 0,
      isGuessed: false,
      word: 'horse',
    });
  });

  it('moves to the next word with the roles swapped, and finishes after the last round', () => {
    let state = expireRound(drawing());
    state = nextRound(state);

    expect(state.phase).toBe('handover');
    expect(state.guesses).toEqual([]);
    expect(currentWord(state)).toBe('castle');
    expect(drawerOf(state.roundIndex)).toBe(2);

    for (let round = 1; round < ROUNDS; round++) {
      state = nextRound(expireRound(startDrawing(showWord(state))));
    }

    expect(state.phase).toBe('finished');
  });

  it('names the player with more points the winner', () => {
    const base = createSecretSketch(WORDS, 'easy');

    expect(winnerOf({ ...base, scores: { 1: 6, 2: 3 } })).toBe(1);
    expect(winnerOf({ ...base, scores: { 1: 2, 2: 3 } })).toBe(2);
    expect(winnerOf({ ...base, scores: { 1: 3, 2: 3 } })).toBeNull();
  });
});
