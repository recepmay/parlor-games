import { type Card, compareCards, fullDeck } from '@/components/modules/high-card/high-card.logic';
import { shuffle } from '@/libraries/utilities/random';
import { opponentOf, type Player } from '@/libraries/utilities/two-player';

export type GameMode = 'local' | 'solo';
export type Guess = 'higher' | 'lower';
export type GuessOutcome = 'correct' | 'push' | 'wrong';

export interface GuessRecord {
  guess: Guess;
  next: Card;
  outcome: GuessOutcome;
  previous: Card;
}

export interface HigherLowerState {
  /** Best run of correct guesses in a row, per player. */
  bestStreaks: Record<Player, number>;
  /** Correct guesses per player. */
  correctCounts: Record<Player, number>;
  current: Card;
  /** The cards still to be drawn, the next card last. */
  deck: readonly Card[];
  /** How many guesses each player has made. */
  guessCounts: Record<Player, number>;
  history: readonly GuessRecord[];
  lives: number;
  mode: GameMode;
  phase: 'finished' | 'guessing';
  player: Player;
  score: number;
  streaks: Record<Player, number>;
}

export const SOLO_LIVES = 3;
export const SOLO_MAX_GUESSES = 20;
export const SOLO_WIN_STREAK = 5;
export const LOCAL_GUESSES_PER_PLAYER = 8;
export const POINTS_PER_CORRECT_GUESS = 10;
export const STREAK_BONUS = 5;
export const STREAK_BONUS_CAP = 5;

const zeroes = (): Record<Player, number> => ({ 1: 0, 2: 0 });

export const shuffledDeck = (): Card[] => shuffle(fullDeck());

/** How many of the cards still in the deck are higher than, lower than or equal to the current card. */
export function countRemaining(state: HigherLowerState): {
  equal: number;
  higher: number;
  lower: number;
} {
  const counts = { equal: 0, higher: 0, lower: 0 };
  for (const card of state.deck) {
    const comparison = compareCards(card, state.current);
    if (comparison === 'tie') counts.equal += 1;
    else if (comparison === 'first') counts.higher += 1;
    else counts.lower += 1;
  }
  return counts;
}

/** Starts a game. The deck can be given so that tests and replays are predictable. */
export function createGame(
  mode: GameMode,
  deck: readonly Card[] = shuffledDeck()
): HigherLowerState {
  const remaining = [...deck];
  const current = remaining.pop();
  if (!current) throw new Error('A game needs a deck with at least one card');
  return {
    bestStreaks: zeroes(),
    correctCounts: zeroes(),
    current,
    deck: remaining,
    guessCounts: zeroes(),
    history: [],
    lives: SOLO_LIVES,
    mode,
    phase: 'guessing',
    player: 1,
    score: 0,
    streaks: zeroes(),
  };
}

export function isFinished(state: HigherLowerState): boolean {
  if (state.mode === 'solo') {
    return state.lives <= 0 || state.guessCounts[1] >= SOLO_MAX_GUESSES;
  }
  return (
    state.guessCounts[1] >= LOCAL_GUESSES_PER_PLAYER &&
    state.guessCounts[2] >= LOCAL_GUESSES_PER_PLAYER
  );
}

export function isSoloWin(state: HigherLowerState): boolean {
  return state.bestStreaks[1] >= SOLO_WIN_STREAK;
}

/** The outcome of a guess. Two cards of the same rank are a push: nobody wins or loses. */
export function judgeGuess(guess: Guess, previous: Card, next: Card): GuessOutcome {
  const comparison = compareCards(next, previous);
  if (comparison === 'tie') return 'push';
  const nextIsHigher = comparison === 'first';
  return nextIsHigher === (guess === 'higher') ? 'correct' : 'wrong';
}

/** Makes a guess, draws the next card and moves on to the next turn. */
export function makeGuess(state: HigherLowerState, guess: Guess): HigherLowerState {
  if (state.phase !== 'guessing') return state;

  const { card: next, deck } = drawCard(state.deck, state.current);
  const outcome = judgeGuess(guess, state.current, next);
  const player = state.player;

  const streaks = { ...state.streaks };
  const bestStreaks = { ...state.bestStreaks };
  const correctCounts = { ...state.correctCounts };
  const guessCounts = { ...state.guessCounts, [player]: state.guessCounts[player] + 1 };
  let score = state.score;
  let lives = state.lives;

  if (outcome === 'correct') {
    streaks[player] += 1;
    bestStreaks[player] = Math.max(bestStreaks[player], streaks[player]);
    correctCounts[player] += 1;
    score += POINTS_PER_CORRECT_GUESS + streakBonus(streaks[player]);
  } else if (outcome === 'wrong') {
    streaks[player] = 0;
    if (state.mode === 'solo') lives -= 1;
  }

  const record: GuessRecord = { guess, next, outcome, previous: state.current };
  const afterGuess: HigherLowerState = {
    ...state,
    bestStreaks,
    correctCounts,
    current: next,
    deck,
    guessCounts,
    history: [...state.history, record],
    lives,
    score,
    streaks,
  };
  return isFinished(afterGuess)
    ? { ...afterGuess, phase: 'finished' }
    : { ...afterGuess, player: state.mode === 'local' ? opponentOf(player) : player };
}

export function streakBonus(streak: number): number {
  return STREAK_BONUS * Math.min(Math.max(streak - 1, 0), STREAK_BONUS_CAP);
}

/** Who has the most correct guesses once a local game is over, or null for a draw. */
export function winnerOf(state: HigherLowerState): null | Player {
  if (state.correctCounts[1] === state.correctCounts[2]) return null;
  return state.correctCounts[1] > state.correctCounts[2] ? 1 : 2;
}

/** Draws the top card. An empty deck is replaced by a freshly shuffled one without the card in play. */
function drawCard(deck: readonly Card[], inPlay: Card): { card: Card; deck: Card[] } {
  const source =
    deck.length > 0 ? [...deck] : shuffledDeck().filter((card) => card.id !== inPlay.id);
  const card = source.pop();
  if (!card) throw new Error('Cannot draw from an empty deck');
  return { card, deck: source };
}
