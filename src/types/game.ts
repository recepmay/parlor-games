export type Difficulty = 'easy' | 'hard' | 'medium';
export const DIFFICULTIES: readonly Difficulty[] = ['easy', 'medium', 'hard'];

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
export type Outcome = 'draw' | 'lose' | 'win';

export type PlayMode = 'cpu' | 'local';

export type Side = 'cpu' | 'you';
