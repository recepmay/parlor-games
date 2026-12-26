import type { Difficulty } from '@/types/game';

import { opponentOf, type Player } from '@/libraries/utilities/game/two-player';
import { normalizeText } from '@/libraries/utilities/text/text';

export interface RoundSummary {
  drawerPoints: number;
  guesserPoints: number;
  isGuessed: boolean;
  word: string;
}

export type SecretSketchPhase = 'drawing' | 'finished' | 'handover' | 'reveal' | 'roundOver';

export interface SecretSketchState {
  difficulty: Difficulty;
  /** The wrong guesses made in the current round, in order. */
  guesses: readonly string[];
  phase: SecretSketchPhase;
  /** Zero-based number of the round being played. */
  roundIndex: number;
  /** How the most recent round ended, shown between rounds. */
  roundSummary: null | RoundSummary;
  scores: Record<Player, number>;
  /** One secret word for each round. */
  words: readonly string[];
}

/** Every player draws this many times, so the rounds always come in pairs. */
export const ROUNDS = 4;

export const SECONDS_BY_DIFFICULTY: Record<Difficulty, number> = {
  easy: 90,
  hard: 45,
  medium: 60,
};

export type GuessOutcome = 'correct' | 'ignored' | 'wrong';

export function createSecretSketch(
  words: readonly string[],
  difficulty: Difficulty
): SecretSketchState {
  if (words.length < ROUNDS) throw new Error(`Secret Sketch needs ${ROUNDS} words`);

  return {
    difficulty,
    guesses: [],
    phase: 'handover',
    roundIndex: 0,
    roundSummary: null,
    scores: { 1: 0, 2: 0 },
    words: words.slice(0, ROUNDS),
  };
}

export function currentWord(state: SecretSketchState): string {
  return state.words[state.roundIndex] ?? '';
}

/** Players take turns to draw: player 1 in the first round, player 2 in the second, and so on. */
export function drawerOf(roundIndex: number): Player {
  return roundIndex % 2 === 0 ? 1 : 2;
}

/** Ends the round when nobody has guessed in time: nobody scores. */
export function expireRound(state: SecretSketchState): SecretSketchState {
  if (state.phase !== 'drawing') return state;

  return {
    ...state,
    phase: 'roundOver',
    roundSummary: { drawerPoints: 0, guesserPoints: 0, isGuessed: false, word: currentWord(state) },
  };
}

export function guesserOf(roundIndex: number): Player {
  return opponentOf(drawerOf(roundIndex));
}

/** A guess is right when it spells the word, ignoring case, spaces, accents and a plural "s". */
export function isCorrectGuess(guess: string, word: string): boolean {
  const normalizedGuess = withoutPlural(normalizeText(guess));

  return normalizedGuess !== '' && normalizedGuess === withoutPlural(normalizeText(word));
}

export function nextRound(state: SecretSketchState): SecretSketchState {
  if (state.phase !== 'roundOver') return state;
  const roundIndex = state.roundIndex + 1;
  if (roundIndex >= ROUNDS) return { ...state, phase: 'finished' };

  return { ...state, guesses: [], phase: 'handover', roundIndex, roundSummary: null };
}

/** The guesser earns more for guessing early. The drawer earns a point for getting the word across. */
export function pointsForGuess(secondsLeft: number, durationSeconds: number) {
  const fractionLeft = Math.min(1, Math.max(0, secondsLeft / durationSeconds));

  return { drawerPoints: 1, guesserPoints: 1 + Math.ceil(fractionLeft * 3) };
}

export function showWord(state: SecretSketchState): SecretSketchState {
  return state.phase === 'handover' ? { ...state, phase: 'reveal' } : state;
}

export function startDrawing(state: SecretSketchState): SecretSketchState {
  return state.phase === 'reveal' ? { ...state, phase: 'drawing' } : state;
}

/** Judges a typed guess. A right guess ends the round and scores it; a wrong one is only noted. */
export function submitGuess(
  state: SecretSketchState,
  guess: string,
  secondsLeft: number
): { outcome: GuessOutcome; state: SecretSketchState } {
  const trimmed = guess.trim();
  if (state.phase !== 'drawing' || trimmed === '') return { outcome: 'ignored', state };

  const word = currentWord(state);

  if (!isCorrectGuess(trimmed, word)) {
    return { outcome: 'wrong', state: { ...state, guesses: [...state.guesses, trimmed] } };
  }

  const { drawerPoints, guesserPoints } = pointsForGuess(
    secondsLeft,
    SECONDS_BY_DIFFICULTY[state.difficulty]
  );

  const drawer = drawerOf(state.roundIndex);
  const guesser = guesserOf(state.roundIndex);

  return {
    outcome: 'correct',
    state: {
      ...state,
      phase: 'roundOver',
      roundSummary: { drawerPoints, guesserPoints, isGuessed: true, word },
      scores: {
        ...state.scores,
        [drawer]: state.scores[drawer] + drawerPoints,
        [guesser]: state.scores[guesser] + guesserPoints,
      },
    },
  };
}

export function winnerOf(state: SecretSketchState): null | Player {
  if (state.scores[1] === state.scores[2]) return null;

  return state.scores[1] > state.scores[2] ? 1 : 2;
}

function withoutPlural(text: string): string {
  return text.length > 3 && text.endsWith('s') ? text.slice(0, -1) : text;
}
