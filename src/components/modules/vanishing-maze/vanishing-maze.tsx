'use client';

import { type PointerEvent, useEffect, useMemo, useRef, useState } from 'react';

import type { GameProps, GameResult } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import Button from '@/components/molecules/button/button';
import DirectionPad from '@/components/molecules/direction-pad/direction-pad';
import { useT } from '@/libraries/contexts/i18n-context';
import { useWindowKey } from '@/libraries/hooks/browser/use-window-key';
import { useBestTime } from '@/libraries/hooks/game/use-best-time';
import { useGameLoop } from '@/libraries/hooks/game/use-game-loop';
import { useMatchResult } from '@/libraries/hooks/game/use-match-result';
import { focusOnMount } from '@/libraries/utilities/browser/focus';
import { type Direction, swipeDirection } from '@/libraries/utilities/game/maze';
import { interiorWalls } from '@/libraries/utilities/game/maze-walls';
import layout from '@/styles/layout.module.scss';

import {
  advance,
  createRound,
  isWallShown,
  nextRound,
  ROUNDS,
  roundTime,
  RULES,
  skipPreview,
  step,
  totalTime,
  type VanishingState,
} from './vanishing-maze.logic';
import styles from './vanishing-maze.module.scss';

const SWIPE_MINIMUM_PIXELS = 24;
const MILLISECONDS_PER_SECOND = 1000;
const MARGIN = 0.1;

const KEYS: Record<string, Direction> = {
  a: 'west',
  arrowdown: 'south',
  arrowleft: 'west',
  arrowright: 'east',
  arrowup: 'north',
  d: 'east',
  s: 'south',
  w: 'north',
};

const seconds = (milliseconds: number): string =>
  (milliseconds / MILLISECONDS_PER_SECOND).toFixed(1);

function VanishingMaze({ difficulty, onFinish }: GameProps) {
  const { t } = useT();
  const bestTime = useBestTime(`vanishing-maze-${difficulty}`);
  const [game, setGame] = useState<VanishingState>(() => createRound(difficulty, 1, Math.random));
  const swipeStart = useRef<null | { horizontal: number; vertical: number }>(null);
  const rules = RULES[difficulty];
  const walls = useMemo(() => interiorWalls(game.maze), [game.maze]);

  useGameLoop(
    (deltaMilliseconds) => setGame((current) => advance(current, deltaMilliseconds)),
    game.phase === 'preview' || game.phase === 'playing'
  );

  const walk = (direction: Direction) => setGame((current) => step(current, direction));
  useWindowKey(
    'keydown',
    (event) => {
      const direction = KEYS[event.key.toLowerCase()];
      if (!direction || event.ctrlKey || event.metaKey || event.altKey) return;
      event.preventDefault();
      walk(direction);
    },
    // Also between the rounds, where the arrows would scroll the page. `step` ignores them then.
    { enabled: game.phase !== 'finished' }
  );

  const isFinished = game.phase === 'finished';

  const result = useMemo<GameResult | null>(
    () =>
      isFinished
        ? {
            headline: t('play.vanishingMaze.winHeadline'),
            outcome: 'win',
            summary: t('play.vanishingMaze.summary', { seconds: seconds(totalTime(game)) }),
          }
        : null,
    [game, isFinished, t]
  );

  useMatchResult(result, onFinish);
  useEffect(() => {
    if (isFinished) bestTime.submit(totalTime(game));
  }, [bestTime, game, isFinished]);

  const startSwipe = (event: PointerEvent<SVGSVGElement>) => {
    swipeStart.current = { horizontal: event.clientX, vertical: event.clientY };
  };

  const endSwipe = (event: PointerEvent<SVGSVGElement>) => {
    const start = swipeStart.current;
    swipeStart.current = null;
    if (!start || game.phase !== 'playing') return;

    const direction = swipeDirection(
      event.clientX - start.horizontal,
      event.clientY - start.vertical,
      SWIPE_MINIMUM_PIXELS
    );

    if (direction) walk(direction);
  };

  const { columns, rows } = game.maze;

  const centre = (cell: number) => ({
    horizontal: (cell % columns) + 0.5,
    vertical: Math.floor(cell / columns) + 0.5,
  });

  const player = centre(game.position);
  const finish = centre(game.finishCell);
  const start = centre(game.startCell);
  const isPreview = game.phase === 'preview';
  const showTrail = game.phase === 'playing' || game.phase === 'roundWon';

  const wallClassName = (key: string) => {
    if (isWallShown(game, key)) return styles.wallShown;

    return rules.visibility === 'faint' ? styles.wallFaint : styles.wallHidden;
  };

  const status = (() => {
    if (isPreview) {
      return {
        text: t('play.vanishingMaze.memorise', {
          seconds: Math.ceil(game.previewMillisecondsLeft / MILLISECONDS_PER_SECOND),
        }),
        tone: 'neutral' as const,
      };
    }

    if (game.phase === 'roundWon') {
      return {
        text: t('play.vanishingMaze.roundWon', { seconds: seconds(roundTime(game)) }),
        tone: 'success' as const,
      };
    }

    if (game.bumps > 0)
      return {
        text: t('play.vanishingMaze.bumped', { bumps: game.bumps }),
        tone: 'danger' as const,
      };

    return { text: t('play.vanishingMaze.walls'), tone: 'neutral' as const };
  })();

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{ label: t('play.vanishingMaze.bumps'), neutral: true, score: game.bumps }}
        middle={t('play.vanishingMaze.round', { round: game.round, total: ROUNDS })}
        you={{
          label: t('play.vanishingMaze.time'),
          neutral: true,
          score: seconds(game.elapsedMilliseconds),
        }}
      />

      <svg
        aria-label={t('play.vanishingMaze.boardLabel', { columns, rows })}
        className={styles.maze}
        onPointerCancel={() => (swipeStart.current = null)}
        onPointerDown={startSwipe}
        onPointerUp={endSwipe}
        viewBox={`${-MARGIN} ${-MARGIN} ${columns + 2 * MARGIN} ${rows + 2 * MARGIN}`}
      >
        <rect className={styles.border} height={rows} width={columns} x={0} y={0} />

        {walls.map((wall) => (
          <line
            className={wallClassName(wall.key)}
            key={wall.key}
            x1={wall.startColumn}
            x2={wall.endColumn}
            y1={wall.startRow}
            y2={wall.endRow}
          />
        ))}

        {showTrail ? (
          <polyline
            className={styles.trail}
            points={game.trail
              .map((cell) => `${centre(cell).horizontal},${centre(cell).vertical}`)
              .join(' ')}
          />
        ) : null}

        <rect
          className={styles.finish}
          height={0.6}
          rx={0.1}
          width={0.6}
          x={finish.horizontal - 0.3}
          y={finish.vertical - 0.3}
        />

        <circle className={styles.start} cx={start.horizontal} cy={start.vertical} r={0.12} />

        <circle className={styles.player} cx={player.horizontal} cy={player.vertical} r={0.3} />
      </svg>

      <StatusLine tone={status.tone}>{status.text}</StatusLine>

      <div className={layout.actionSlot}>
        {isPreview ? (
          <Button onClick={() => setGame((current) => skipPreview(current))} variant="start">
            {t('play.vanishingMaze.startNow')}
          </Button>
        ) : null}

        {game.phase === 'roundWon' ? (
          <Button
            onClick={() => setGame((current) => nextRound(current, Math.random))}
            ref={focusOnMount}
            variant="accent"
          >
            {game.round >= ROUNDS
              ? t('play.vanishingMaze.seeResult')
              : t('play.vanishingMaze.nextMaze')}
          </Button>
        ) : null}
      </div>

      <DirectionPad
        disabled={game.phase !== 'playing'}
        label={t('play.vanishingMaze.padLabel')}
        onStep={walk}
      />

      <p className={layout.hint}>
        {t('play.vanishingMaze.hint', {
          best: bestTime.best === null ? t('play.vanishingMaze.noBest') : seconds(bestTime.best),
        })}
      </p>
    </div>
  );
}

VanishingMaze.displayName = 'VanishingMaze';

export default VanishingMaze;
