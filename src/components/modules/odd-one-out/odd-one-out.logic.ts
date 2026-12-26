import type { Difficulty } from '@/types/game';

import { isPrime } from '@/libraries/utilities/data/numbers';
import { pick, randomInt, sample, shuffle } from '@/libraries/utilities/game/random';

export type ChallengeKind = 'number' | 'visual' | 'word';

export type NumberRule =
  | 'even'
  | 'multipleOfFive'
  | 'multipleOfSeven'
  | 'multipleOfThree'
  | 'odd'
  | 'palindrome'
  | 'prime'
  | 'square';

export interface OddAnswer {
  isCorrect: boolean;
  points: number;
  /** How many whole seconds the player took, at least one. A timeout counts as the full time. */
  responseSeconds: number;
  /** The option that was picked, or null when time ran out. */
  selectedIndex: null | number;
}

export interface OddOption {
  /** What is written on the option: the word or the number. Visual options have none. */
  label: string;
  visual?: VisualSpec;
}

export interface OddQuestion {
  kind: ChallengeKind;
  oddIndex: number;
  options: readonly OddOption[];
  /** Why the odd one is different, for the explanation shown after answering. */
  reason: Reason;
}

export type Reason =
  | { difference: VisualDifference; kind: 'visual' }
  | { groupName: string; kind: 'word'; oddGroupName: string }
  | { kind: 'number'; rule: NumberRule };

export interface RunState {
  answeredCount: number;
  correctCount: number;
  lastAnswer: null | OddAnswer;
  phase: 'answered' | 'asking' | 'finished';
  questionIndex: number;
  questions: readonly OddQuestion[];
  /** Total of all the response times, for the average. */
  responseSecondsTotal: number;
  score: number;
}

export type Shape = 'circle' | 'diamond' | 'hexagon' | 'square' | 'star' | 'triangle';

export type ShapeColour = 'blue' | 'green' | 'orange' | 'purple' | 'red';
export type VisualDifference = 'colour' | 'shape' | 'size';

export interface VisualSpec {
  colour: ShapeColour;
  shape: Shape;
  size: 'large' | 'small';
}

/** A group of words that belong together, as the content file stores it. */
export interface WordGroup {
  id: string;
  items: readonly string[];
  name: string;
  /** A group that is easy to mix up with this one, used on hard. */
  neighbour?: string;
  /** Groups with words that belong here as well, such as dog breeds and mammals. Never mixed. */
  overlaps?: readonly string[];
}

export const QUESTIONS_PER_RUN = 10;

/** A run counts as won when this many questions were answered correctly. */
export const WIN_THRESHOLD = 7;

export const BASE_POINTS = 10;

export const SECONDS_BY_DIFFICULTY: Record<Difficulty, number> = {
  easy: 12,
  hard: 8,
  medium: 10,
};

export const OPTIONS_BY_DIFFICULTY: Record<Difficulty, number> = {
  easy: 4,
  hard: 6,
  medium: 5,
};

const SHAPES: readonly Shape[] = ['circle', 'diamond', 'hexagon', 'square', 'star', 'triangle'];

const SHAPE_COLOURS: readonly ShapeColour[] = ['blue', 'green', 'orange', 'purple', 'red'];

const RULES_BY_DIFFICULTY: Record<Difficulty, readonly NumberRule[]> = {
  easy: ['even', 'odd'],
  hard: ['prime', 'multipleOfSeven', 'square', 'palindrome'],
  medium: ['multipleOfThree', 'multipleOfFive', 'square', 'even'],
};

const RULE_TESTS: Record<NumberRule, (value: number) => boolean> = {
  even: (value) => value % 2 === 0,
  multipleOfFive: (value) => value % 5 === 0,
  multipleOfSeven: (value) => value % 7 === 0,
  multipleOfThree: (value) => value % 3 === 0,
  odd: (value) => value % 2 === 1,
  palindrome: (value) => String(value) === [...String(value)].reverse().join(''),
  prime: isPrime,
  square: (value) => Number.isInteger(Math.sqrt(value)),
};

const LARGEST_NUMBER: Record<Difficulty, number> = { easy: 40, hard: 200, medium: 100 };

const NUMBER_ATTEMPTS = 300;

export function advance(state: RunState): RunState {
  if (state.phase !== 'answered') return state;
  const questionIndex = state.questionIndex + 1;
  if (questionIndex >= state.questions.length) return { ...state, phase: 'finished' };

  return { ...state, lastAnswer: null, phase: 'asking', questionIndex };
}

/** Records the answer to the current question. Pass `null` as the choice when time runs out. */
export function answerQuestion(
  state: RunState,
  selectedIndex: null | number,
  secondsLeft: number,
  durationSeconds: number
): RunState {
  if (state.phase !== 'asking') return state;
  const question = state.questions[state.questionIndex];
  if (!question) return state;

  const isCorrect = selectedIndex === question.oddIndex;

  const responseSeconds =
    selectedIndex === null ? durationSeconds : Math.max(1, durationSeconds - secondsLeft);

  const points = isCorrect ? BASE_POINTS + Math.max(0, Math.floor(secondsLeft)) : 0;

  return {
    ...state,
    answeredCount: state.answeredCount + 1,
    correctCount: state.correctCount + (isCorrect ? 1 : 0),
    lastAnswer: { isCorrect, points, responseSeconds, selectedIndex },
    phase: 'answered',
    responseSecondsTotal: state.responseSecondsTotal + responseSeconds,
    score: state.score + points,
  };
}

/** The average response time in seconds, to one decimal place. Zero before any answer. */
export function averageResponseSeconds(state: RunState): number {
  if (state.answeredCount === 0) return 0;

  return Math.round((state.responseSecondsTotal / state.answeredCount) * 10) / 10;
}

/** The challenges for one run, mixing the three kinds so that each comes up at least three times. */
export function buildQuestions(
  groups: readonly WordGroup[],
  difficulty: Difficulty,
  count = QUESTIONS_PER_RUN
): OddQuestion[] {
  const kinds: ChallengeKind[] = ['word', 'number', 'visual'];

  const sequence = shuffle(
    Array.from({ length: count }, (_, index) => kinds[index % kinds.length] as ChallengeKind)
  );

  return sequence.map((kind) => {
    if (kind === 'word') return createWordQuestion(groups, difficulty);
    if (kind === 'number') return createNumberQuestion(difficulty);

    return createVisualQuestion(difficulty);
  });
}

/**
 * Numbers where all but one fit a rule. No other rule may single out a different number, so
 * that the odd one is the only sensible answer; candidates that fail this are thrown away.
 */
export function createNumberQuestion(difficulty: Difficulty): OddQuestion {
  const optionCount = OPTIONS_BY_DIFFICULTY[difficulty];
  const largest = LARGEST_NUMBER[difficulty];

  for (let attempt = 0; attempt < NUMBER_ATTEMPTS; attempt++) {
    const rule = pick(RULES_BY_DIFFICULTY[difficulty]);
    const test = RULE_TESTS[rule];
    const everyNumber = Array.from({ length: largest - 1 }, (_, offset) => offset + 2);
    const fitting = everyNumber.filter(test);
    const notFitting = everyNumber.filter((value) => !test(value));
    if (fitting.length < optionCount - 1 || notFitting.length === 0) continue;

    const oddNumber = pick(notFitting);
    const numbers = shuffle([...sample(fitting, optionCount - 1), oddNumber]);
    const oddIndex = numbers.indexOf(oddNumber);
    const isolated = isolatedIndexes(numbers);

    if (isolated.size === 1 && isolated.has(oddIndex)) {
      return {
        kind: 'number',
        oddIndex,
        options: numbers.map((value) => ({ label: String(value) })),
        reason: { kind: 'number', rule },
      };
    }
  }

  throw new Error('Could not build an unambiguous number question');
}

export function createRun(questions: readonly OddQuestion[]): RunState {
  return {
    answeredCount: 0,
    correctCount: 0,
    lastAnswer: null,
    phase: questions.length > 0 ? 'asking' : 'finished',
    questionIndex: 0,
    questions,
    responseSecondsTotal: 0,
    score: 0,
  };
}

export function createVisualQuestion(difficulty: Difficulty): OddQuestion {
  const optionCount = OPTIONS_BY_DIFFICULTY[difficulty];

  const difference: VisualDifference = { easy: 'shape', hard: 'size', medium: 'colour' }[
    difficulty
  ] as VisualDifference;

  const shape = pick(SHAPES);
  const colour = pick(SHAPE_COLOURS);
  const common: VisualSpec = { colour, shape, size: 'large' };

  const odd: VisualSpec =
    difference === 'shape'
      ? { ...common, shape: pick(SHAPES.filter((candidate) => candidate !== shape)) }
      : difference === 'colour'
        ? { ...common, colour: pick(SHAPE_COLOURS.filter((candidate) => candidate !== colour)) }
        : { ...common, size: 'small' };

  const oddIndex = randomInt(0, optionCount);

  return {
    kind: 'visual',
    oddIndex,
    options: Array.from({ length: optionCount }, (_, index) => ({
      label: '',
      visual: index === oddIndex ? odd : common,
    })),
    reason: { difference, kind: 'visual' },
  };
}

/** It is enough that one of the two groups names the other. */
const doOverlap = (first: WordGroup, second: WordGroup): boolean =>
  first.overlaps?.includes(second.id) === true || second.overlaps?.includes(first.id) === true;

/** Words where all but one belong to one group. On hard the odd word comes from a similar group. */
export function createWordQuestion(
  groups: readonly WordGroup[],
  difficulty: Difficulty
): OddQuestion {
  const optionCount = OPTIONS_BY_DIFFICULTY[difficulty];
  const majority = pick(groups.filter((group) => group.items.length >= optionCount - 1));
  const neighbour = groups.find((group) => group.id === majority.neighbour);

  const oddGroup =
    difficulty === 'hard' && neighbour
      ? neighbour
      : pick(
          groups.filter(
            (group) =>
              group.id !== majority.id &&
              group.id !== majority.neighbour &&
              !doOverlap(group, majority)
          )
        );

  const oddWord = pick(oddGroup.items);
  const words = shuffle([...sample(majority.items, optionCount - 1), oddWord]);

  return {
    kind: 'word',
    oddIndex: words.indexOf(oddWord),
    options: words.map((label) => ({ label })),
    reason: { groupName: majority.name, kind: 'word', oddGroupName: oddGroup.name },
  };
}

/**
 * The indexes that some number rule singles out: the only number that fits it, or the only
 * one that does not. A question is clear when the only such index is the intended one.
 */
export function isolatedIndexes(numbers: readonly number[]): Set<number> {
  const isolated = new Set<number>();

  for (const test of Object.values(RULE_TESTS)) {
    const fitting = numbers.flatMap((value, index) => (test(value) ? [index] : []));
    if (fitting.length === 1) isolated.add(fitting[0] as number);

    if (fitting.length === numbers.length - 1) {
      const missing = numbers.findIndex((value) => !test(value));
      isolated.add(missing);
    }
  }

  return isolated;
}

export function numberFits(rule: NumberRule, value: number): boolean {
  return RULE_TESTS[rule](value);
}

/** Keeps the groups that have a name and enough words to build a question from. */
export function parseGroups(raw: readonly WordGroup[]): WordGroup[] {
  return raw.filter(
    (group) => group.name !== '' && group.items.length >= OPTIONS_BY_DIFFICULTY.hard
  );
}
