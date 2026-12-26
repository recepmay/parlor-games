import type { Difficulty } from '@/types/game';

import { pick, sample } from '@/libraries/utilities/game/random';
import { opponentOf, type Player } from '@/libraries/utilities/game/two-player';

export type ChainEndReason = 'gave-up' | 'no-word' | 'timeout';

export interface ChainEntry {
  player: Player;
  word: string;
}

export interface ChainState {
  chain: readonly ChainEntry[];
  /** The player whose turn it is. */
  current: Player;
  endReason: ChainEndReason | null;
  /** The player who could not carry on. Null while the round is still going. */
  loser: null | Player;
  status: 'ended' | 'playing';
}

export type WordCheck = { ok: false; reason: WordProblem } | { ok: true; word: string };

/** Words grouped by their first letter, for the computer player. */
export type WordIndex = ReadonlyMap<string, readonly string[]>;

export type WordProblem = 'letters-only' | 'repeated' | 'too-short' | 'unknown' | 'wrong-letter';

const MINIMUM_WORD_LENGTH = 3;

export const SECONDS_BY_DIFFICULTY: Record<Difficulty, number> = {
  easy: 25,
  hard: 12,
  medium: 18,
};

/** How many candidate replies the computer weighs up on hard, before picking the trickiest. */
const HARD_CANDIDATE_COUNT = 30;

/** The longest word the computer plays on easy, so that it does not show off. */
const EASY_LONGEST_WORD = 6;

export function buildWordIndex(words: Iterable<string>): WordIndex {
  const index = new Map<string, string[]>();

  for (const word of words) {
    const letter = word.charAt(0);
    index.set(letter, [...(index.get(letter) ?? []), word]);
  }

  return index;
}

/**
 * Judges a typed word: it must be letters only, long enough, start with the required letter,
 * be in the dictionary and not have been played already.
 */
export function checkWord(
  state: ChainState,
  rawWord: string,
  dictionary: ReadonlySet<string>
): WordCheck {
  const word = rawWord.trim().toLowerCase();
  if (!/^[a-z]+$/.test(word)) return { ok: false, reason: 'letters-only' };
  if (word.length < MINIMUM_WORD_LENGTH) return { ok: false, reason: 'too-short' };
  const letter = requiredLetter(state);
  if (letter !== null && !word.startsWith(letter)) return { ok: false, reason: 'wrong-letter' };
  if (state.chain.some((entry) => entry.word === word)) return { ok: false, reason: 'repeated' };
  if (!dictionary.has(word)) return { ok: false, reason: 'unknown' };

  return { ok: true, word };
}

/** The computer's reply, or null when it has no unused word left for the letter. */
export function chooseComputerWord(
  state: ChainState,
  index: WordIndex,
  difficulty: Difficulty
): null | string {
  const letter = requiredLetter(state);
  if (letter === null) return null;
  const played = new Set(state.chain.map((entry) => entry.word));
  const unused = (index.get(letter) ?? []).filter((word) => !played.has(word));

  const candidates =
    difficulty === 'easy' ? unused.filter((word) => word.length <= EASY_LONGEST_WORD) : unused;

  const pool = candidates.length > 0 ? candidates : unused;
  if (pool.length === 0) return null;
  if (difficulty !== 'hard') return pick(pool);

  // On hard the computer sets a trap: it plays the word whose last letter leaves the fewest replies.
  return sample(pool, HARD_CANDIDATE_COUNT).reduce((trickiest, word) =>
    repliesAfter(word, index, played) < repliesAfter(trickiest, index, played) ? word : trickiest
  );
}

export function createChain(): ChainState {
  return { chain: [], current: 1, endReason: null, loser: null, status: 'playing' };
}

/** Ends the round: the player whose turn it is could not play a word. */
export function forfeit(state: ChainState, endReason: ChainEndReason): ChainState {
  if (state.status === 'ended') return state;

  return { ...state, endReason, loser: state.current, status: 'ended' };
}

/** Adds a word that has passed `checkWord` and hands the turn to the other player. */
export function playWord(state: ChainState, word: string): ChainState {
  if (state.status === 'ended') return state;

  return {
    ...state,
    chain: [...state.chain, { player: state.current, word }],
    current: opponentOf(state.current),
  };
}

/** The letter the next word has to start with, or null before the first word. */
export function requiredLetter(state: ChainState): null | string {
  const last = state.chain.at(-1);

  return last ? lastLetterOf(last.word) : null;
}

/** How many words each player has played. */
export function wordsPlayedBy(state: ChainState, player: Player): number {
  return state.chain.filter((entry) => entry.player === player).length;
}

function lastLetterOf(word: string): string {
  return word.charAt(word.length - 1);
}

function repliesAfter(word: string, index: WordIndex, played: ReadonlySet<string>): number {
  const replies = index.get(lastLetterOf(word)) ?? [];

  return replies.filter((reply) => reply !== word && !played.has(reply)).length;
}
