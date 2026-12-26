import type { Difficulty } from '@/types/game';

import { drawFromSeed, drawIntegerFromSeed } from '@/libraries/utilities/game/seeded-random';

/**
 * One fact about the wire that has to be cut. Positions are counted from the left, starting at 0.
 * Every clue is true of the right wire, and several wires may share a clue until enough clues are given.
 */
export type Clue =
  | { colour: WireColour; kind: 'adjacentTo' }
  | { colour: WireColour; kind: 'colour' }
  | { colour: WireColour; kind: 'leftOf' }
  | { colour: WireColour; kind: 'notColour' }
  | { colour: WireColour; kind: 'rightOf' }
  | { kind: 'first' }
  | { kind: 'last' }
  | { kind: 'onlyOfColour' }
  | { kind: 'pattern'; pattern: WirePattern }
  | { kind: 'position'; position: number };

export interface DefuseState {
  /** Wires that have been cut, wrong ones included. */
  cut: readonly number[];
  defused: number;
  difficulty: Difficulty;
  mistakes: number;
  puzzle: Puzzle;
  puzzleNumber: number;
  score: number;
  secondsLeft: number;
  seed: number;
  status: Status;
}

export interface Puzzle {
  /** The one wire that satisfies every clue. */
  answer: number;
  clues: readonly Clue[];
  wires: readonly Wire[];
}

export interface Rules {
  /** Seconds on the clock for each puzzle. */
  seconds: number;
  wireCount: number;
}

export type Status = 'defused' | 'exploded' | 'finished' | 'playing';

export interface Wire {
  colour: WireColour;
  pattern: WirePattern;
}

export type WireColour = 'black' | 'blue' | 'green' | 'red' | 'white' | 'yellow';

export type WirePattern = 'solid' | 'striped';

export const COLOURS: readonly WireColour[] = ['red', 'blue', 'green', 'yellow', 'white', 'black'];
export const PUZZLES_PER_GAME = 5;
export const PUZZLES_TO_WIN = 3;
export const MAXIMUM_MISTAKES = 3;
export const MISTAKE_PENALTY_SECONDS = 8;
export const BASE_POINTS = 100;
export const POINTS_PER_SECOND_LEFT = 2;
const POINTS_LOST_PER_MISTAKE = 20;
export const MINIMUM_POINTS = 20;

export const RULES: Record<Difficulty, Rules> = {
  easy: { seconds: 75, wireCount: 4 },
  hard: { seconds: 45, wireCount: 6 },
  medium: { seconds: 60, wireCount: 5 },
};

/** The positions that satisfy every clue. A good puzzle has exactly one. */
export function candidates(wires: readonly Wire[], clues: readonly Clue[]): number[] {
  return wires
    .map((_, position) => position)
    .filter((position) => clues.every((clue) => satisfies(clue, wires, position)));
}

export function createGame(difficulty: Difficulty, seed: number): DefuseState {
  return startPuzzle(
    {
      cut: [],
      defused: 0,
      difficulty,
      mistakes: 0,
      puzzle: { answer: 0, clues: [], wires: [] },
      puzzleNumber: 0,
      score: 0,
      secondsLeft: 0,
      seed,
      status: 'playing',
    },
    1
  );
}

/** Cuts a wire. The right one defuses the bomb. A wrong one costs time and a mistake. */
export function cutWire(state: DefuseState, position: number): DefuseState {
  if (state.status !== 'playing' || state.cut.includes(position)) return state;
  if (position < 0 || position >= state.puzzle.wires.length) return state;
  const cut = [...state.cut, position];

  if (position === state.puzzle.answer) {
    const points = Math.max(
      MINIMUM_POINTS,
      BASE_POINTS +
        state.secondsLeft * POINTS_PER_SECOND_LEFT -
        state.mistakes * POINTS_LOST_PER_MISTAKE
    );

    return {
      ...state,
      cut,
      defused: state.defused + 1,
      score: state.score + points,
      status: 'defused',
    };
  }

  const mistakes = state.mistakes + 1;
  const secondsLeft = Math.max(0, state.secondsLeft - MISTAKE_PENALTY_SECONDS);
  const exploded = mistakes >= MAXIMUM_MISTAKES || secondsLeft === 0;

  return { ...state, cut, mistakes, secondsLeft, status: exploded ? 'exploded' : 'playing' };
}

/**
 * Makes a puzzle with exactly one right wire. Clues that are true of the answer are added one at a
 * time, choosing at random among those that rule out at least one other wire, until only the answer
 * is left. A puzzle that needs only a position clue is thrown away, so that the clues take thought.
 */
export function generatePuzzle(
  wireCount: number,
  seed: number
): { nextSeed: number; puzzle: Puzzle } {
  let current = seed;

  for (let attempt = 0; attempt < 200; attempt++) {
    const made = tryGenerate(wireCount, current);
    current = made.nextSeed;
    if (made.puzzle) return { nextSeed: current, puzzle: made.puzzle };
  }

  throw new Error('Could not generate a puzzle');
}

/** Moves on to the next bomb, or ends the game after the last. */
export function nextPuzzle(state: DefuseState): DefuseState {
  if (state.status !== 'defused' && state.status !== 'exploded') return state;
  if (state.puzzleNumber >= PUZZLES_PER_GAME) return { ...state, status: 'finished' };

  return startPuzzle(state, state.puzzleNumber + 1);
}

/** Whether a clue is true of the wire at a position. */
export function satisfies(clue: Clue, wires: readonly Wire[], position: number): boolean {
  const wire = wires[position] as Wire;

  switch (clue.kind) {
    case 'adjacentTo':
      return [position - 1, position + 1].some((other) => wires[other]?.colour === clue.colour);
    case 'colour':
      return wire.colour === clue.colour;
    case 'first':
      return position === 0;
    case 'last':
      return position === wires.length - 1;
    case 'leftOf':
      return wires.some((other, index) => index > position && other.colour === clue.colour);
    case 'notColour':
      return wire.colour !== clue.colour;
    case 'onlyOfColour':
      return wires.filter((other) => other.colour === wire.colour).length === 1;
    case 'pattern':
      return wire.pattern === clue.pattern;
    case 'position':
      return position === clue.position;
    case 'rightOf':
      return wires.some((other, index) => index < position && other.colour === clue.colour);
  }
}

/** One second passes. When the clock reaches zero the bomb goes off. */
export function tick(state: DefuseState): DefuseState {
  if (state.status !== 'playing') return state;
  const secondsLeft = state.secondsLeft - 1;

  return secondsLeft <= 0
    ? { ...state, secondsLeft: 0, status: 'exploded' }
    : { ...state, secondsLeft };
}

/** Every clue that is true of the wire at a position. */
export function trueCluesFor(wires: readonly Wire[], position: number): Clue[] {
  const colours = [...new Set(wires.map((wire) => wire.colour))];

  const possible: Clue[] = [
    { kind: 'first' },
    { kind: 'last' },
    { kind: 'onlyOfColour' },
    { kind: 'pattern', pattern: 'solid' },
    { kind: 'pattern', pattern: 'striped' },
    { kind: 'position', position },
    ...COLOURS.flatMap((colour): Clue[] => [
      { colour, kind: 'colour' },
      { colour, kind: 'notColour' },
    ]),
    ...colours.flatMap((colour): Clue[] => [
      { colour, kind: 'adjacentTo' },
      { colour, kind: 'leftOf' },
      { colour, kind: 'rightOf' },
    ]),
  ];

  return possible.filter((clue) => satisfies(clue, wires, position));
}

export const isWon = (state: DefuseState): boolean => state.defused >= PUZZLES_TO_WIN;

function startPuzzle(state: DefuseState, puzzleNumber: number): DefuseState {
  const rules = RULES[state.difficulty];
  const { nextSeed, puzzle } = generatePuzzle(rules.wireCount, state.seed);

  return {
    ...state,
    cut: [],
    mistakes: 0,
    puzzle,
    puzzleNumber,
    secondsLeft: rules.seconds,
    seed: nextSeed,
    status: 'playing',
  };
}

function tryGenerate(
  wireCount: number,
  startSeed: number
): { nextSeed: number; puzzle: null | Puzzle } {
  let seed = startSeed;
  const wires: Wire[] = [];

  for (let index = 0; index < wireCount; index++) {
    const colourDraw = drawIntegerFromSeed(seed, 0, COLOURS.length);
    const patternDraw = drawFromSeed(colourDraw.nextSeed);
    seed = patternDraw.nextSeed;
    wires.push({
      colour: COLOURS[colourDraw.value] as WireColour,
      pattern: patternDraw.value < 0.35 ? 'striped' : 'solid',
    });
  }

  const answerDraw = drawIntegerFromSeed(seed, 0, wireCount);
  seed = answerDraw.nextSeed;
  const answer = answerDraw.value;

  const clues: Clue[] = [];
  let remaining = candidates(wires, clues);
  const usable = trueCluesFor(wires, answer).filter((clue) => clue.kind !== 'position');

  while (remaining.length > 1) {
    const helpful = usable.filter(
      (clue) => candidates(wires, [...clues, clue]).length < remaining.length
    );

    if (helpful.length === 0) return { nextSeed: seed, puzzle: null };
    const choice = drawIntegerFromSeed(seed, 0, helpful.length);
    seed = choice.nextSeed;
    clues.push(helpful[choice.value] as Clue);
    remaining = candidates(wires, clues);
  }

  // At least two clues, so that the puzzle is more than a single hint.
  if (clues.length < 2) return { nextSeed: seed, puzzle: null };

  return { nextSeed: seed, puzzle: { answer, clues, wires } };
}
