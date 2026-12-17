'use client';

import { type PointerEvent, useEffect, useMemo, useRef, useState } from 'react';

import type { GameProps, GameResult } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import { type Direction } from '@/components/modules/maze-race/maze-race.logic';
import { interiorWalls } from '@/components/modules/maze-race/maze-walls';
import { swipeDirection } from '@/components/modules/vanishing-maze/vanishing-maze.logic';
import Button from '@/components/molecules/button/button';
import DirectionPad from '@/components/molecules/direction-pad/direction-pad';
import { useT } from '@/libraries/contexts/i18n-context';
import { useBestScore } from '@/libraries/hooks/use-best-score';
import { useGameLoop } from '@/libraries/hooks/use-game-loop';
import { useMatchResult } from '@/libraries/hooks/use-match-result';
import { useWindowKey } from '@/libraries/hooks/use-window-key';
import layout from '@/styles/layout.module.scss';

import {
  advance,
  createEscape,
  type EscapeState,
  isVisible,
  move,
  RULES,
  scoreOf,
} from './maze-escape.logic';
import styles from './maze-escape.module.scss';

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

function MazeEscape({ difficulty, onFinish }: GameProps) {
  const { t } = useT();
  const bestScore = useBestScore(`maze-escape-${difficulty}`);
  const [game, setGame] = useState<EscapeState>(() => createEscape(difficulty, Math.random));
  const [isPaused, setIsPaused] = useState(false);
  const swipeStart = useRef<null | { horizontal: number; vertical: number }>(null);
  const isPlaying = game.phase === 'playing';
  const isRunning = isPlaying && !isPaused;
  const walls = useMemo(() => interiorWalls(game.maze), [game.maze]);
  const { columns, rows } = game.maze;

  useGameLoop(
    (deltaMilliseconds) => setGame((current) => advance(current, deltaMilliseconds)),
    isRunning
  );

  const walk = (direction: Direction) => setGame((current) => move(current, direction));
  useWindowKey(
    'keydown',
    (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const key = event.key.toLowerCase();
      if (key === 'p' || key === 'escape') {
        setIsPaused((paused) => !paused);
        return;
      }
      const direction = KEYS[key];
      if (!direction || isPaused) return;
      event.preventDefault();
      walk(direction);
    },
    { enabled: isPlaying }
  );

  const restart = () => {
    setGame(createEscape(difficulty, Math.random));
    setIsPaused(false);
  };

  const result = useMemo<GameResult | null>(() => {
    if (isPlaying) return null;
    const escaped = game.phase === 'escaped';
    return {
      headline: escaped ? t('play.mazeEscape.winHeadline') : t('play.mazeEscape.loseHeadline'),
      outcome: escaped ? 'win' : 'lose',
      summary: t('play.mazeEscape.summary', { gems: game.gemsCollected, score: scoreOf(game) }),
    };
  }, [game, isPlaying, t]);
  useMatchResult(result, onFinish);
  useEffect(() => {
    if (!isPlaying) bestScore.submit(scoreOf(game));
  }, [bestScore, game, isPlaying]);

  const startSwipe = (event: PointerEvent<SVGSVGElement>) => {
    swipeStart.current = { horizontal: event.clientX, vertical: event.clientY };
  };
  const endSwipe = (event: PointerEvent<SVGSVGElement>) => {
    const start = swipeStart.current;
    swipeStart.current = null;
    if (!start || !isRunning) return;
    const direction = swipeDirection(
      event.clientX - start.horizontal,
      event.clientY - start.vertical,
      SWIPE_MINIMUM_PIXELS
    );
    if (direction) walk(direction);
  };

  const centre = (cell: number) => ({
    horizontal: (cell % columns) + 0.5,
    vertical: Math.floor(cell / columns) + 0.5,
  });
  const player = centre(game.position);
  const secondsLeft = Math.ceil(game.millisecondsLeft / MILLISECONDS_PER_SECOND);
  const isSeen = (cell: number) => game.explored[cell] === true;

  const status = (() => {
    if (game.phase === 'escaped')
      return { text: t('play.mazeEscape.escaped'), tone: 'success' as const };
    if (game.phase === 'timeUp')
      return { text: t('play.mazeEscape.timeUp'), tone: 'danger' as const };
    if (isPaused) return { text: t('play.mazeEscape.paused'), tone: 'neutral' as const };
    switch (game.lastEvent) {
      case 'door':
        return { text: t('play.mazeEscape.doorOpened'), tone: 'success' as const };
      case 'gem':
        return { text: t('play.mazeEscape.gemFound'), tone: 'success' as const };
      case 'key':
        return { text: t('play.mazeEscape.keyFound'), tone: 'success' as const };
      case 'locked':
        return { text: t('play.mazeEscape.locked'), tone: 'danger' as const };
      default:
        return { text: t('play.mazeEscape.prompt'), tone: 'neutral' as const };
    }
  })();

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{
          label: t('play.mazeEscape.gems'),
          neutral: true,
          score: `${game.gemsCollected}/${game.gemsCollected + game.gems.length}`,
        }}
        middle={t('play.mazeEscape.keysHeld', { keys: game.heldKeys.length })}
        you={{ label: t('play.mazeEscape.time'), neutral: true, score: secondsLeft }}
      />

      <div className={styles.stage}>
        <svg
          aria-label={t('play.mazeEscape.boardLabel', { columns, rows })}
          className={styles.maze}
          onPointerCancel={() => (swipeStart.current = null)}
          onPointerDown={startSwipe}
          onPointerUp={endSwipe}
          role="img"
          viewBox={`${-MARGIN} ${-MARGIN} ${columns + 2 * MARGIN} ${rows + 2 * MARGIN}`}
        >
          {game.explored.map((_, cell) => (
            <rect
              className={
                isVisible(game, cell) ? styles.lit : isSeen(cell) ? styles.remembered : styles.fog
              }
              height={1.02}
              key={cell}
              width={1.02}
              x={cell % columns}
              y={Math.floor(cell / columns)}
            />
          ))}
          {walls
            .filter((wall) => {
              const [cell] = wall.key.split(':');
              return (
                isSeen(Number(cell)) ||
                isSeen(Number(cell) + (wall.key.endsWith('east') ? 1 : columns))
              );
            })
            .map((wall) => (
              <line
                className={styles.wall}
                key={wall.key}
                x1={wall.startColumn}
                x2={wall.endColumn}
                y1={wall.startRow}
                y2={wall.endRow}
              />
            ))}
          <rect className={styles.border} height={rows} width={columns} x={0} y={0} />

          {isSeen(game.finishCell) ? (
            <rect
              className={styles.exit}
              height={0.7}
              rx={0.1}
              width={0.7}
              x={centre(game.finishCell).horizontal - 0.35}
              y={centre(game.finishCell).vertical - 0.35}
            />
          ) : null}
          {game.doors.map((cell, index) =>
            isSeen(cell) && !game.openedDoors.includes(index) ? (
              <g key={`door-${index}`}>
                <rect
                  className={styles.door}
                  height={0.76}
                  rx={0.08}
                  width={0.76}
                  x={centre(cell).horizontal - 0.38}
                  y={centre(cell).vertical - 0.38}
                />
                <text
                  className={styles.markLabel}
                  x={centre(cell).horizontal}
                  y={centre(cell).vertical}
                >
                  {index + 1}
                </text>
              </g>
            ) : null
          )}
          {game.keys.map((cell, index) =>
            cell >= 0 && isSeen(cell) ? (
              <g key={`key-${index}`}>
                <circle
                  className={styles.key}
                  cx={centre(cell).horizontal}
                  cy={centre(cell).vertical}
                  r={0.3}
                />
                <text
                  className={styles.markLabel}
                  x={centre(cell).horizontal}
                  y={centre(cell).vertical}
                >
                  {index + 1}
                </text>
              </g>
            ) : null
          )}
          {game.gems.map((cell) =>
            isSeen(cell) ? (
              <rect
                className={styles.gem}
                height={0.34}
                key={`gem-${cell}`}
                transform={`rotate(45 ${centre(cell).horizontal} ${centre(cell).vertical})`}
                width={0.34}
                x={centre(cell).horizontal - 0.17}
                y={centre(cell).vertical - 0.17}
              />
            ) : null
          )}
          <circle className={styles.player} cx={player.horizontal} cy={player.vertical} r={0.28} />
        </svg>
        {isPaused ? <p className={styles.pauseCover}>{t('play.mazeEscape.pausedCover')}</p> : null}
      </div>

      <StatusLine tone={status.tone}>{status.text}</StatusLine>

      <div className={styles.actions}>
        <Button
          disabled={!isPlaying}
          icon={isPaused ? 'play' : undefined}
          onClick={() => setIsPaused((paused) => !paused)}
          variant="secondary"
        >
          {isPaused ? t('play.mazeEscape.resume') : t('play.mazeEscape.pause')}
        </Button>
        <Button icon="restart" onClick={restart} variant="ghost">
          {t('play.mazeEscape.restart')}
        </Button>
      </div>

      <DirectionPad disabled={!isRunning} label={t('play.mazeEscape.padLabel')} onStep={walk} />
      <p className={layout.hint}>
        {t('play.mazeEscape.hint', { best: bestScore.best, view: RULES[difficulty].visionRadius })}
      </p>
    </div>
  );
}

MazeEscape.displayName = 'MazeEscape';

export default MazeEscape;
