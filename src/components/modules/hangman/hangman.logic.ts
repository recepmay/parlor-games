/** Number of wrong guesses allowed. Each one adds a body part to the figure. */
export const MAX_MISSES = 6;

export const BODY_PARTS = ['head', 'body', 'leftArm', 'rightArm', 'leftLeg', 'rightLeg'] as const;
export type BodyPart = (typeof BODY_PARTS)[number];

export interface HangmanState {
  guessed: readonly string[];
  word: string;
}

export const misses = ({ guessed, word }: HangmanState): string[] =>
  guessed.filter((letter) => !word.includes(letter));

export const isWon = ({ guessed, word }: HangmanState): boolean =>
  [...word].every((letter) => guessed.includes(letter));

export const isLost = (state: HangmanState): boolean => misses(state).length >= MAX_MISSES;

export const revealedIndexes = ({ guessed, word }: HangmanState): Set<number> =>
  new Set([...word].flatMap((letter, index) => (guessed.includes(letter) ? [index] : [])));

/** Adds a letter if the game is still running and the letter is new. */
export function guessLetter(state: HangmanState, letter: string): HangmanState {
  if (isWon(state) || isLost(state) || state.guessed.includes(letter)) return state;

  return { ...state, guessed: [...state.guessed, letter] };
}

/** The parts that are on the figure after a given number of misses. */
export const partsAfter = (missCount: number): readonly BodyPart[] =>
  BODY_PARTS.slice(0, Math.min(missCount, BODY_PARTS.length));
