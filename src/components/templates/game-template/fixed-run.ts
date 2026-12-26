import type { ReactNode } from 'react';

import type { ResultAction } from '@/components/molecules/result-panel/result-panel';
import type { GameResult, Level, OnlineMatch, RunProgress } from '@/types/game';
import type { Roster } from '@/types/players';

/** A run that others play too, such as a daily game or the challenge of a friend: nothing to choose. */
export interface FixedRun {
  /** `onLeave` is for a way back that stays on this page, where following the link would change nothing. */
  back: { href: string; label: string; onLeave?: () => void };
  difficulty: Level;
  /** Shown as the round info when the goal is not the one of the game itself. */
  goal?: ReactNode;
  /** True when this run finished something bigger, such as all games of the day. */
  isCelebrated?: boolean;
  /** Whether the result goes into the record of the game. */
  isCounted: boolean;
  /** True for a daily game of today that was not finished before: it brings double points. */
  isDaily?: boolean;
  /** True when the run cannot be played again, because its answer is known afterwards. */
  isOnce: boolean;
  /** True when the end of an earlier visit is only shown again. */
  isQuiet?: boolean;
  /** Decides the outcome where the game itself has another goal. */
  judge?: (result: GameResult) => GameResult;
  /** For a match between two people: who plays, and the line to the other one when they are elsewhere. */
  match?: { online?: OnlineMatch; roster: Roster };
  moreActions: readonly ResultAction[];
  onFinish: (result: GameResult) => void;
  /** Shown below the game. */
  panel?: ReactNode;
  progress?: RunProgress;
  /** Left out for a game in which nothing depends on chance. */
  seed?: number;
  /** Shown right below the board. */
  underBoard?: ReactNode;
}
