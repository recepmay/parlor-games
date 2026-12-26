'use client';

import classNames from 'classnames';
import { useCallback, useMemo, useState } from 'react';

import type { GameProps, GameResult } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import TimerBar from '@/components/atoms/timer-bar/timer-bar';
import Button from '@/components/molecules/button/button';
import StartGate from '@/components/molecules/start-gate/start-gate';
import { useT } from '@/libraries/contexts/i18n-context';
import { useBestScore } from '@/libraries/hooks/game/use-best-score';
import { useCountdown } from '@/libraries/hooks/game/use-countdown';
import { useMatchResult } from '@/libraries/hooks/game/use-match-result';
import { focusOnMount } from '@/libraries/utilities/browser/focus';
import { freshSeed } from '@/libraries/utilities/game/seeded-random';
import layout from '@/styles/layout.module.scss';

import {
  beginMemorise,
  beginRecall,
  type BlitzState,
  COUNTDOWN_SECONDS,
  createGame,
  missedCells,
  nextLevel,
  positionOf,
  recallSeconds,
  RULES,
  selectCell,
  START_LIVES,
  timeUp,
} from './color-recall.logic';
import styles from './color-recall.module.scss';

function ColorRecall({ difficulty, onFinish }: GameProps) {
  const { t } = useT();
  const rules = RULES[difficulty];
  const [game, setGame] = useState<BlitzState>(() => createGame(difficulty, freshSeed()));
  const [hasStarted, setHasStarted] = useState(false);
  const best = useBestScore(`color-recall:${difficulty}`);
  const { submit } = best;

  const isTimed =
    game.phase === 'countdown' || game.phase === 'memorise' || game.phase === 'recall';

  const durationSeconds =
    game.phase === 'countdown'
      ? COUNTDOWN_SECONDS
      : game.phase === 'memorise'
        ? rules.memoriseSeconds
        : recallSeconds(game.pattern.length);

  const runKey = `${game.level}-${game.lives}-${game.phase}`;

  /** Applies a new state, and keeps the highest level when the game ends. */
  const apply = useCallback(
    (next: BlitzState) => {
      setGame(next);
      if (next.phase === 'finished') submit(next.highestLevel);
    },
    [submit]
  );

  const handleExpire = () => {
    if (game.phase === 'countdown') setGame(beginMemorise(game));
    else if (game.phase === 'memorise') setGame(beginRecall(game));
    else if (game.phase === 'recall') apply(timeUp(game));
  };

  const { secondsLeft } = useCountdown({
    durationSeconds,
    isRunning: hasStarted && isTimed,
    onExpire: handleExpire,
    runKey,
  });

  const result = useMemo<GameResult | null>(() => {
    if (game.phase !== 'finished') return null;

    return {
      headline: t('play.colorRecall.headline', { level: game.highestLevel }),
      outcome: game.isWon ? 'win' : 'lose',
      summary: t('play.colorRecall.summary', { score: game.score }),
    };
  }, [game, t]);

  useMatchResult(result, onFinish);

  const missed =
    game.phase === 'failed' || (game.phase === 'finished' && !game.isWon) ? missedCells(game) : [];

  const cellCount = rules.gridSize * rules.gridSize;

  const describeCell = (cell: number) => {
    const { column, row } = positionOf(cell, rules.gridSize);
    const isLit = game.phase === 'memorise' && game.pattern.includes(cell);
    const isFound = game.selected.includes(cell);
    const isMissed = missed.includes(cell);

    const state = isLit
      ? t('play.colorRecall.cellLit')
      : isFound
        ? t('play.colorRecall.cellFound')
        : isMissed
          ? t('play.colorRecall.cellMissed')
          : t('play.colorRecall.cellDark');

    return t('play.colorRecall.cellLabel', { column, row, state });
  };

  const status = (() => {
    if (!hasStarted) {
      return {
        text: t('play.colorRecall.statusIdle', { goal: rules.goalLevel }),
        tone: 'neutral' as const,
      };
    }

    if (game.phase === 'countdown') {
      return {
        text: t('play.colorRecall.statusCountdown', { seconds: secondsLeft }),
        tone: 'neutral' as const,
      };
    }

    if (game.phase === 'memorise') {
      return {
        text: t('play.colorRecall.statusMemorise', {
          count: game.pattern.length,
          seconds: secondsLeft,
        }),
        tone: 'you' as const,
      };
    }

    if (game.phase === 'recall') {
      return {
        text: t('play.colorRecall.statusRecall', {
          found: game.selected.length,
          seconds: secondsLeft,
          total: game.pattern.length,
        }),
        tone: 'you' as const,
      };
    }

    if (game.phase === 'cleared')
      return {
        text: t('play.colorRecall.statusCleared', { level: game.level }),
        tone: 'success' as const,
      };
    if (game.phase === 'failed')
      return {
        text: t('play.colorRecall.statusFailed', { lives: game.lives }),
        tone: 'danger' as const,
      };

    return {
      text: game.isWon
        ? t('play.colorRecall.statusWon')
        : t('play.colorRecall.statusLost', { level: game.highestLevel }),
      tone: game.isWon ? ('success' as const) : ('danger' as const),
    };
  })();

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{ label: t('play.colorRecall.bestLabel'), neutral: true, score: best.best }}
        middle={
          <span>
            {t('play.colorRecall.levelOf', { goal: rules.goalLevel, level: game.level })}

            <br />

            {t('play.colorRecall.lives', {
              lives: Math.max(game.lives, 0),
              total: START_LIVES,
            })}
          </span>
        }
        you={{ label: t('play.colorRecall.scoreLabel'), score: game.score }}
      />

      <TimerBar
        durationMs={durationSeconds * 1000}
        label={t('play.colorRecall.timerLabel')}
        runKey={runKey}
        running={hasStarted && isTimed}
      />

      <StartGate
        isWaiting={!hasStarted}
        label={t('play.colorRecall.start')}
        onStart={() => setHasStarted(true)}
      >
        <div
          aria-label={t('play.colorRecall.gridLabel')}
          className={styles.grid}
          role="group"
          style={{ '--grid-size': rules.gridSize } as React.CSSProperties}
        >
          {Array.from({ length: cellCount }, (_, cell) => {
            const isLit = game.phase === 'memorise' && game.pattern.includes(cell);
            const isFound = game.selected.includes(cell);

            return (
              <button
                aria-label={describeCell(cell)}
                className={classNames(
                  styles.cell,
                  isLit && styles.lit,
                  isLit && styles[game.colours[cell] ?? 'blue'],
                  isFound && styles.found,
                  missed.includes(cell) && styles.missed
                )}
                disabled={game.phase !== 'recall' || isFound}
                key={cell}
                onClick={() => apply(selectCell(game, cell, secondsLeft))}
                type="button"
              />
            );
          })}
        </div>
      </StartGate>

      <StatusLine tone={status.tone}>{status.text}</StatusLine>

      <div className={layout.actionSlot}>
        {(game.phase === 'cleared' || game.phase === 'failed') && (
          <Button
            icon="next"
            onClick={() => setGame(nextLevel(game))}
            ref={focusOnMount}
            variant="accent"
          >
            {game.phase === 'cleared'
              ? t('play.colorRecall.nextLevel')
              : t('play.colorRecall.tryAgain')}
          </Button>
        )}
      </div>
    </div>
  );
}

ColorRecall.displayName = 'ColorRecall';

export default ColorRecall;
