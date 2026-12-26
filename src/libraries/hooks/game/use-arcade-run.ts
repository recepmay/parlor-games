'use client';

import { useRef, useState } from 'react';

import type { GameResult, Outcome } from '@/types/game';

import { useLater } from '@/libraries/hooks/browser/use-later';
import { useWindowKey } from '@/libraries/hooks/browser/use-window-key';

import { useAutoPause } from './use-auto-pause';
import { useBestScore } from './use-best-score';

export type ArcadePhase = 'over' | 'paused' | 'ready' | 'running';

export interface ArcadeRunOptions {
  /** A run that ends with at least this score counts as a win, unless `finish` says otherwise. */
  goal: number;
  onFinish: (result: GameResult) => void;
  /** Where the best score is kept, for example `gap-glider:easy`. Leave it out to keep none. */
  storageKey?: string;
}

const FINISH_DELAY_MS = 700;
const PAUSE_KEYS = ['p', 'P', 'Escape'];

/**
 * The life cycle every arcade game shares: waiting to start, running, paused and over.
 * It pauses by itself when the tab is hidden, handles the P and Escape keys, keeps the
 * best score and reports the result to the game template after a short pause.
 */
export function useArcadeRun({ goal, onFinish, storageKey }: ArcadeRunOptions) {
  const later = useLater();
  const { best, submit } = useBestScore(storageKey);
  const [phase, setPhase] = useState<ArcadePhase>('ready');
  // Frames can arrive again before React has stopped the loop, and a run must end only once.
  const ended = useRef(false);

  const start = () => setPhase('running');
  const pause = () => setPhase((current) => (current === 'running' ? 'paused' : current));
  const resume = () => setPhase((current) => (current === 'paused' ? 'running' : current));

  const togglePause = () =>
    setPhase((current) =>
      current === 'running' ? 'paused' : current === 'paused' ? 'running' : current
    );

  /**
   * Ends the run. `describe` receives the best score, which may be the new one. Games
   * that are won by something other than a score pass the outcome themselves.
   */
  const finish = (
    score: number,
    describe: (bestScore: number) => string,
    outcome: Outcome = score >= goal ? 'win' : 'lose'
  ) => {
    if (ended.current) return false;
    ended.current = true;
    setPhase('over');
    const isRecord = submit(score);
    const summary = describe(Math.max(best, score));
    // The first score ever is no record worth a celebration.
    const isNewBest = isRecord && best > 0;
    later(
      () => onFinish({ ...(isNewBest && { isNewBest }), outcome, score, summary }),
      FINISH_DELAY_MS
    );

    return isRecord;
  };

  useAutoPause(phase === 'running', pause);
  useWindowKey(
    'keydown',
    (event) => {
      if (!PAUSE_KEYS.includes(event.key)) return;
      event.preventDefault();
      togglePause();
    },
    { enabled: phase === 'running' || phase === 'paused' }
  );

  return { best, finish, pause, phase, resume, start, togglePause };
}
