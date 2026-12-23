import type { Roster, Standing } from './players';

export type Difficulty = 'easy' | 'hard' | 'medium';

/**
 * What a turn game gets in an online match. The game plays its own side with its own input and
 * sends each move it makes. It applies each move the others make. Both sides run the same rules,
 * so they stay in step.
 */
export interface OnlineMatch {
  /** The seat this device plays. */
  localSeatId: string;
  /** What `writePrivateNote` kept for this match, or null. Plain data that still has to be checked. */
  readPrivateNote: () => unknown;
  /** Tells the other seats about a move. `payload` must be plain data. `turn` counts moves from 0. */
  send: (payload: unknown, turn: number) => void;
  /**
   * Calls the listener for each move another seat makes, in order. Moves that arrived before the
   * game started listening are delivered first. After a refresh those are all the moves of the
   * match, including the ones this seat made. Meant for one listener at a time.
   */
  subscribe: (listener: (payload: unknown, seatId: string) => void) => () => void;
  /**
   * Keeps something on this device that the others must not see, such as a hidden fleet, so that it
   * is still there after the page is refreshed. `note` must be plain data.
   */
  writePrivateNote: (note: unknown) => void;
}
export const DIFFICULTIES: readonly Difficulty[] = ['easy', 'medium', 'hard'];

/** The five levels of the games whose challenge is their content: questions, words, countries. */
export type Level = 'easy' | 'hard' | 'medium' | 'veryEasy' | 'veryHard';
export const LEVELS: readonly Level[] = ['veryEasy', 'easy', 'medium', 'hard', 'veryHard'];

export const isLevel = (value: string): value is Level =>
  (LEVELS as readonly string[]).includes(value);

export const isDifficulty = (value: string): value is Difficulty =>
  (DIFFICULTIES as readonly string[]).includes(value);

/** The props every game component receives from the game template. */
export interface GameProps {
  difficulty: Difficulty;
  mode: PlayMode;
  onFinish: (result: GameResult) => void;
  /** Only in `online` mode, for turn games: the line to the other seats of the room. */
  online?: OnlineMatch;
  /** Who is at the table. Games that only need one player can ignore it. */
  players: Roster;
  /**
   * Set in an online match of a score game: everybody gets the same number, and with it the same
   * obstacles in the same order.
   */
  seed?: number;
}

/** What every game reports to the shell when a match ends. */
export interface GameResult {
  /** Overrides the default "You won!" / "You lost" headline, for games with no opponent. Already translated. */
  headline?: string;
  outcome: Outcome;
  /** The final score, for games that are played for a score. It is what lets people take turns and compare. */
  score?: number;
  /** The final ranking of a match between several people, best first. */
  standings?: readonly Standing[];
  /** Short line shown under the headline, e.g. "3 – 1". Already translated. */
  summary?: string;
}
/** What a game with five levels receives. Every `Difficulty` is also a `Level`. */
export interface LevelGameProps extends Omit<GameProps, 'difficulty'> {
  difficulty: Level;
}
export type Outcome = 'draw' | 'lose' | 'win';

/**
 * Who plays. `solo` is one person against the game itself, `cpu` a person against the computer,
 * `local` two people on one device, `party` three or more on one device and `online` people on
 * their own devices, in a room.
 */
export type PlayMode = 'cpu' | 'local' | 'online' | 'party' | 'solo';

export type Side = 'cpu' | 'you';
