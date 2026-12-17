export type Difficulty = 'easy' | 'hard' | 'medium';
export const DIFFICULTIES: readonly Difficulty[] = ['easy', 'medium', 'hard'];

/** The five levels of the games whose challenge is their content: questions, words, countries. */
export type Level = 'easy' | 'hard' | 'medium' | 'veryEasy' | 'veryHard';
export const LEVELS: readonly Level[] = ['veryEasy', 'easy', 'medium', 'hard', 'veryHard'];

export const isLevel = (value: string): value is Level =>
  (LEVELS as readonly string[]).includes(value);

/** The props every game component receives from the game template. */
export interface GameProps {
  difficulty: Difficulty;
  mode: PlayMode;
  onFinish: (result: GameResult) => void;
}

/** What every game reports to the shell when a match ends. */
export interface GameResult {
  /** Overrides the default "You won!" / "You lost" headline, for games with no opponent. Already translated. */
  headline?: string;
  outcome: Outcome;
  /** Short line shown under the headline, e.g. "3 – 1". Already translated. */
  summary?: string;
}
/** What a game with five levels receives. Every `Difficulty` is also a `Level`. */
export interface LevelGameProps extends Omit<GameProps, 'difficulty'> {
  difficulty: Level;
}
export type Outcome = 'draw' | 'lose' | 'win';

/** `solo` is one player against the game itself, with no CPU opponent to tune. */
export type PlayMode = 'cpu' | 'local' | 'solo';

export type Side = 'cpu' | 'you';
