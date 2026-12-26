import type { Difficulty } from '@/types/game';

import { shuffle } from '@/libraries/utilities/game/random';
import { type Player, PLAYERS } from '@/libraries/utilities/game/two-player';
import { levenshtein, normalizeText } from '@/libraries/utilities/text/text';

export type AnswerCheck = 'empty' | 'ok' | 'unknown' | 'wrong-letter';

export type CategoriesMode = 'local' | 'solo';

export interface CategoriesState {
  lastAnswer: null | RoundEnd;
  mode: CategoriesMode;
  phase: 'answered' | 'asking' | 'finished';
  roundIndex: number;
  rounds: readonly Round[];
  scores: Record<Player, number>;
  /** How many rounds each player answered correctly. */
  validAnswers: Record<Player, number>;
}

export type CategoryId = 'animals' | 'countries' | 'food' | 'professions' | 'sports';

/** What a category knows: every answer that is accepted for it. */
export type CategoryItems = Readonly<Record<CategoryId, readonly string[]>>;

export interface Round {
  categoryId: CategoryId;
  /** A single upper-case letter. */
  letter: string;
}

export interface RoundEnd {
  /** The accepted answer, for a round that was answered. */
  answer?: string;
  kind: 'passed' | 'timeout' | 'valid';
  points: number;
}

export const ROUNDS_PER_GAME = 8;

export const SECONDS_BY_DIFFICULTY: Record<Difficulty, number> = {
  easy: 25,
  hard: 12,
  medium: 18,
};

export const BASE_POINTS = 10;

/** A solo game counts as won when this many rounds were answered correctly. */
export const SOLO_WIN_THRESHOLD = 5;

/** A letter is only used for a category if at least this many answers start with it. */
const MINIMUM_ANSWERS_PER_LETTER = 3;

/** A long list also knows rare words, so there a letter needs this share of all answers. */
const MINIMUM_SHARE_PER_LETTER = 0.012;

/** In a shorter word one wrong letter often makes another word. */
const SHORTEST_WORD_WITH_TYPO = 6;

export const CATEGORY_IDS: readonly CategoryId[] = [
  'animals',
  'countries',
  'food',
  'professions',
  'sports',
];

export function advance(state: CategoriesState): CategoriesState {
  if (state.phase !== 'answered') return state;
  const roundIndex = state.roundIndex + 1;
  if (roundIndex >= state.rounds.length) return { ...state, phase: 'finished' };

  return { ...state, lastAnswer: null, phase: 'asking', roundIndex };
}

/**
 * Picks the rounds of a game: every round has a different category and letter pair,
 * and the categories are spread out as evenly as the number of rounds allows.
 */
export function buildRounds(
  items: CategoryItems,
  count = ROUNDS_PER_GAME,
  shuffleItems: <T>(values: readonly T[]) => T[] = shuffle
): Round[] {
  const queues = shuffleItems(CATEGORY_IDS).map((categoryId) => ({
    categoryId,
    letters: shuffleItems(lettersFor(items[categoryId])),
  }));

  const rounds: Round[] = [];

  while (rounds.length < count && queues.some((queue) => queue.letters.length > 0)) {
    for (const queue of queues) {
      const letter = queue.letters.pop();

      if (letter !== undefined && rounds.length < count) {
        rounds.push({ categoryId: queue.categoryId, letter });
      }
    }
  }

  return rounds;
}

/**
 * Whether a typed answer is accepted for the round. Case, spaces, accents and a plural do not matter,
 * and a longer word may have one wrong letter: people type this against the clock.
 */
export function checkAnswer(round: Round, rawAnswer: string, items: CategoryItems): AnswerCheck {
  const answer = withoutPlural(normalizeText(rawAnswer));
  if (answer === '') return 'empty';
  if (!answer.startsWith(round.letter.toLowerCase())) return 'wrong-letter';

  const known = items[round.categoryId].some((item) => {
    const accepted = withoutPlural(normalizeText(item));

    return (
      accepted === answer ||
      (accepted.length >= SHORTEST_WORD_WITH_TYPO && levenshtein(accepted, answer) === 1)
    );
  });

  return known ? 'ok' : 'unknown';
}

export function createCategories(rounds: readonly Round[], mode: CategoriesMode): CategoriesState {
  return {
    lastAnswer: null,
    mode,
    phase: rounds.length > 0 ? 'asking' : 'finished',
    roundIndex: 0,
    rounds,
    scores: { 1: 0, 2: 0 },
    validAnswers: { 1: 0, 2: 0 },
  };
}

/** A couple of accepted answers to show after a round that nobody answered. */
export function exampleAnswers(round: Round, items: CategoryItems, count = 2): string[] {
  return items[round.categoryId]
    .filter((item) => normalizeText(item).startsWith(round.letter.toLowerCase()))
    .slice(0, count);
}

/** Ends the round without an answer: time ran out, or the player chose to pass. */
export function giveUpRound(state: CategoriesState, kind: 'passed' | 'timeout'): CategoriesState {
  if (state.phase !== 'asking') return state;

  return { ...state, lastAnswer: { kind, points: 0 }, phase: 'answered' };
}

/** The letters that have enough answers in a category to make a fair round. */
export function lettersFor(answers: readonly string[]): string[] {
  const counts = new Map<string, number>();

  for (const answer of answers) {
    const letter = normalizeText(answer).charAt(0).toUpperCase();
    if (letter !== '') counts.set(letter, (counts.get(letter) ?? 0) + 1);
  }

  const minimum = Math.max(MINIMUM_ANSWERS_PER_LETTER, answers.length * MINIMUM_SHARE_PER_LETTER);

  return [...counts]
    .filter(([, count]) => count >= minimum)
    .map(([letter]) => letter)
    .sort();
}

/** Two players take turns, player 1 first. Alone, every round is player 1's. */
export function playerFor(roundIndex: number, mode: CategoriesMode): Player {
  if (mode === 'solo') return 1;

  return PLAYERS[roundIndex % PLAYERS.length] as Player;
}

/** Scores a correct answer. A wrong one changes nothing, so the player can try again until time runs out. */
export function submitAnswer(
  state: CategoriesState,
  rawAnswer: string,
  secondsLeft: number,
  items: CategoryItems
): { check: AnswerCheck; state: CategoriesState } {
  const round = state.rounds[state.roundIndex];
  if (state.phase !== 'asking' || !round) return { check: 'empty', state };

  const check = checkAnswer(round, rawAnswer, items);
  if (check !== 'ok') return { check, state };

  const points = BASE_POINTS + Math.max(0, Math.floor(secondsLeft));
  const player = playerFor(state.roundIndex, state.mode);

  return {
    check,
    state: {
      ...state,
      lastAnswer: { answer: rawAnswer.trim(), kind: 'valid', points },
      phase: 'answered',
      scores: { ...state.scores, [player]: state.scores[player] + points },
      validAnswers: { ...state.validAnswers, [player]: state.validAnswers[player] + 1 },
    },
  };
}

/** Whoever has more points wins. A tie has no winner. */
export function winnerOf(state: CategoriesState): null | Player {
  if (state.scores[1] === state.scores[2]) return null;

  return state.scores[1] > state.scores[2] ? 1 : 2;
}

function withoutPlural(text: string): string {
  if (text.length > 4 && text.endsWith('ies')) return `${text.slice(0, -3)}y`;

  return text.length > 3 && text.endsWith('s') ? text.slice(0, -1) : text;
}
