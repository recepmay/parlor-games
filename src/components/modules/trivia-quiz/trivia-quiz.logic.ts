import {
  type FreshMemory,
  orderFresh,
  rememberDealt,
} from '@/libraries/utilities/game/fresh-picks';
import { levelsByDistance } from '@/libraries/utilities/game/levels';
import { shuffle } from '@/libraries/utilities/game/random';
import { type Player, PLAYERS } from '@/libraries/utilities/game/two-player';
import { isLevel, type Level } from '@/types/game';

export type CategoryChoice = 'all' | TriviaCategory;

export interface PlayedAnswer {
  isCorrect: boolean;
  points: number;
  /** The option that was picked, or null when time ran out. */
  selectedIndex: null | number;
}

/** A question as shown: the options are already in their random order. */
export interface PreparedQuestion {
  category: TriviaCategory;
  correctIndex: number;
  explanation: string;
  options: readonly string[];
  prompt: string;
}

/** A question as the JSON file stores it, before its category and difficulty are checked. */
export interface RawTriviaQuestion {
  answer: string;
  category: string;
  difficulty: string;
  explanation: string;
  question: string;
  wrong: readonly string[];
}

export type TriviaCategory =
  'culture' | 'geography' | 'history' | 'nature' | 'science' | 'sport' | 'technology';

export type TriviaMode = 'local' | 'solo';

/** A question as it is stored in the question set. */
export interface TriviaQuestion {
  answer: string;
  category: TriviaCategory;
  difficulty: Level;
  explanation: string;
  question: string;
  wrong: readonly string[];
}

export interface TriviaState {
  /** Correct answers given by each player. */
  correctAnswers: Record<Player, number>;
  /** The answer to the current question, once it has been given. */
  lastAnswer: null | PlayedAnswer;
  mode: TriviaMode;
  phase: 'answered' | 'asking' | 'finished';
  questionIndex: number;
  questions: readonly PreparedQuestion[];
  scores: Record<Player, number>;
}

export const TRIVIA_CATEGORIES: readonly TriviaCategory[] = [
  'science',
  'geography',
  'history',
  'culture',
  'sport',
  'nature',
  'technology',
];

export const QUESTIONS_PER_QUIZ = 10;

/** Remembers which questions this player has been asked, so a new quiz starts with unseen ones. */
const FRESH_QUESTIONS: FreshMemory<TriviaQuestion> = {
  keyOf: (question) => question.question,
  scope: 'trivia-quiz',
};

export const SECONDS_BY_DIFFICULTY: Record<Level, number> = {
  easy: 20,
  hard: 10,
  medium: 15,
  veryEasy: 30,
  veryHard: 7,
};

/** A right answer is worth this many points, plus one for every second left on the clock. */
export const BASE_POINTS = 10;

/** A solo quiz counts as won when this many questions were answered correctly. */
export const SOLO_WIN_THRESHOLD = 6;

export function advance(state: TriviaState): TriviaState {
  if (state.phase !== 'answered') return state;
  const questionIndex = state.questionIndex + 1;
  if (questionIndex >= state.questions.length) return { ...state, phase: 'finished' };

  return { ...state, lastAnswer: null, phase: 'asking', questionIndex };
}

/** Records the answer to the current question. Pass `null` as the choice when time runs out. */
export function answerQuestion(
  state: TriviaState,
  selectedIndex: null | number,
  secondsLeft: number
): TriviaState {
  if (state.phase !== 'asking') return state;
  const question = state.questions[state.questionIndex];
  if (!question) return state;

  const isCorrect = selectedIndex === question.correctIndex;
  const points = isCorrect ? BASE_POINTS + Math.max(0, Math.floor(secondsLeft)) : 0;
  const player = playerFor(state.questionIndex, state.mode);

  return {
    ...state,
    correctAnswers: {
      ...state.correctAnswers,
      [player]: state.correctAnswers[player] + (isCorrect ? 1 : 0),
    },
    lastAnswer: { isCorrect, points, selectedIndex },
    phase: 'answered',
    scores: { ...state.scores, [player]: state.scores[player] + points },
  };
}

/**
 * Picks the questions for one quiz, in random order, each with its options in random order.
 * The chosen difficulty comes first; the neighbouring ones fill in if a category runs short.
 */
export function buildQuiz(
  questions: readonly TriviaQuestion[],
  category: CategoryChoice,
  difficulty: Level,
  count = QUESTIONS_PER_QUIZ,
  shuffleItems: <T>(items: readonly T[]) => T[] = shuffle
): PreparedQuestion[] {
  const inCategory = questions.filter(
    (question) => category === 'all' || question.category === category
  );

  const ordered = levelsByDistance(difficulty).flatMap((tier) =>
    orderFresh(
      FRESH_QUESTIONS,
      inCategory.filter((question) => question.difficulty === tier),
      shuffleItems
    )
  );

  const dealt = ordered.slice(0, count);
  rememberDealt(FRESH_QUESTIONS, dealt);

  return shuffleItems(dealt).map((question) => prepare(question, shuffleItems));
}

export function createTrivia(
  questions: readonly PreparedQuestion[],
  mode: TriviaMode
): TriviaState {
  return {
    correctAnswers: { 1: 0, 2: 0 },
    lastAnswer: null,
    mode,
    phase: questions.length > 0 ? 'asking' : 'finished',
    questionIndex: 0,
    questions,
    scores: { 1: 0, 2: 0 },
  };
}

/** Keeps the questions whose category and difficulty are known and that have three wrong options. */
export function parseQuestions(raw: readonly RawTriviaQuestion[]): TriviaQuestion[] {
  return raw.flatMap((entry) => {
    const { category, difficulty } = entry;
    if (!isCategory(category) || !isLevel(difficulty) || entry.wrong.length !== 3) return [];

    return [{ ...entry, category, difficulty }];
  });
}

/** Two players take turns, player 1 first. Alone, every question is player 1's. */
export function playerFor(questionIndex: number, mode: TriviaMode): Player {
  if (mode === 'solo') return 1;

  return PLAYERS[questionIndex % PLAYERS.length] as Player;
}

/** Whoever has more points wins. A tie has no winner. */
export function winnerOf(state: TriviaState): null | Player {
  if (state.scores[1] === state.scores[2]) return null;

  return state.scores[1] > state.scores[2] ? 1 : 2;
}

function isCategory(value: string): value is TriviaCategory {
  return (TRIVIA_CATEGORIES as readonly string[]).includes(value);
}

function prepare(
  question: TriviaQuestion,
  shuffleItems: <T>(items: readonly T[]) => T[]
): PreparedQuestion {
  const options = shuffleItems([question.answer, ...question.wrong]);

  return {
    category: question.category,
    correctIndex: options.indexOf(question.answer),
    explanation: question.explanation,
    options,
    prompt: question.question,
  };
}
