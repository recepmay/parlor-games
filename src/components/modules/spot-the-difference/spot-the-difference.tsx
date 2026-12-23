'use client';

import classNames from 'classnames';
import { type KeyboardEvent, type PointerEvent, useEffect, useId, useMemo, useState } from 'react';

import type { GameProps, GameResult } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import Button from '@/components/molecules/button/button';
import { useT } from '@/libraries/contexts/i18n-context';
import { useBestScore } from '@/libraries/hooks/use-best-score';
import { useLater } from '@/libraries/hooks/use-later';
import { useMatchResult } from '@/libraries/hooks/use-match-result';
import { focusOnMount } from '@/libraries/utilities/focus';
import { startVisibleInterval } from '@/libraries/utilities/visible-interval';
import layout from '@/styles/layout.module.scss';

import { polygonPoints } from './scene-geometry';
import {
  CLICK_TOLERANCE,
  createGame,
  type Difference,
  differencesInLevel,
  HINT_PENALTY_SECONDS,
  hintFor,
  LEVELS,
  nextLevel,
  pick,
  type Point,
  type Scene,
  SCENE_SIZE,
  type Shape,
  type SpotState,
  tick,
  WRONG_CLICK_PENALTY_SECONDS,
} from './spot-the-difference.logic';
import styles from './spot-the-difference.module.scss';

const ONE_SECOND_MILLISECONDS = 1000;
const HINT_SHOWN_MILLISECONDS = 2500;
const MISS_SHOWN_MILLISECONDS = 700;
const CURSOR_STEP = 4;
const LOW_TIME_SECONDS = 10;

type PictureName = 'changed' | 'original';

interface PictureProps {
  cursor: null | Point;
  found: readonly Difference[];
  hint: Difference | null;
  label: string;
  miss: null | Point;
  onPick: (point: Point) => void;
  scene: Scene;
}

/** One of the two pictures. A click, tap or Enter key on it picks a place. */
function Picture({ cursor, found, hint, label, miss, onPick, scene }: PictureProps) {
  const gradientId = useId();
  const pointFrom = (event: PointerEvent<SVGSVGElement>): Point => {
    const box = event.currentTarget.getBoundingClientRect();
    return {
      x: ((event.clientX - box.left) / box.width) * SCENE_SIZE,
      y: ((event.clientY - box.top) / box.height) * SCENE_SIZE,
    };
  };
  return (
    <svg
      aria-label={label}
      className={styles.picture}
      onPointerDown={(event) => onPick(pointFrom(event))}
      role="img"
      viewBox={`0 0 ${SCENE_SIZE} ${SCENE_SIZE}`}
    >
      <defs>
        <linearGradient id={gradientId} x1="0" x2="1" y1="0" y2="1">
          <stop className={styles[`stopStart${scene.background[0]}`]} offset="0" />
          <stop className={styles[`stopEnd${scene.background[1]}`]} offset="1" />
        </linearGradient>
      </defs>
      <rect fill={`url(#${gradientId})`} height={SCENE_SIZE} width={SCENE_SIZE} />
      {scene.shapes.map((shape) => (
        <ShapeMark key={shape.id} shape={shape} />
      ))}
      {found.flatMap((difference) =>
        difference.places.map((place, index) => (
          <circle
            className={styles.found}
            cx={place.x}
            cy={place.y}
            key={`${difference.id}-${index}`}
            r={Math.max(place.radius - CLICK_TOLERANCE + 1, 4)}
          />
        ))
      )}
      {hint
        ? hint.places.map((place, index) => (
            <circle
              className={styles.hint}
              cx={place.x}
              cy={place.y}
              key={index}
              r={place.radius + 2}
            />
          ))
        : null}
      {miss ? (
        <g className={styles.miss}>
          <line x1={miss.x - 3} x2={miss.x + 3} y1={miss.y - 3} y2={miss.y + 3} />
          <line x1={miss.x - 3} x2={miss.x + 3} y1={miss.y + 3} y2={miss.y - 3} />
        </g>
      ) : null}
      {cursor ? (
        <g className={styles.cursor}>
          <circle cx={cursor.x} cy={cursor.y} r={5} />
          <line x1={cursor.x - 8} x2={cursor.x + 8} y1={cursor.y} y2={cursor.y} />
          <line x1={cursor.x} x2={cursor.x} y1={cursor.y - 8} y2={cursor.y + 8} />
        </g>
      ) : null}
    </svg>
  );
}

function ShapeMark({ shape }: { shape: Shape }) {
  const colourClass = styles[`colour${shape.colour}`];
  const corners = polygonPoints(shape);
  if (corners) return <polygon className={colourClass} points={corners} />;
  if (shape.kind === 'square') {
    return (
      <rect
        className={colourClass}
        height={shape.radius * 1.7}
        transform={`rotate(${shape.rotation} ${shape.x} ${shape.y})`}
        width={shape.radius * 1.7}
        x={shape.x - shape.radius * 0.85}
        y={shape.y - shape.radius * 0.85}
      />
    );
  }
  if (shape.kind === 'ring') {
    return (
      <circle
        className={styles[`ring${shape.colour}`]}
        cx={shape.x}
        cy={shape.y}
        r={shape.radius * 0.8}
      />
    );
  }
  return <circle className={colourClass} cx={shape.x} cy={shape.y} r={shape.radius} />;
}

function SpotTheDifference({ difficulty, onFinish }: GameProps) {
  const { t } = useT();
  const later = useLater();
  const bestScore = useBestScore(`spot-the-difference-${difficulty}`);
  const keyboardHelpId = useId();
  const [game, setGame] = useState<SpotState>(() => createGame(difficulty, Math.random));
  const [hint, setHint] = useState<Difference | null>(null);
  const [miss, setMiss] = useState<null | Point>(null);
  const [cursor, setCursor] = useState<null | Point>(null);
  const [lastFound, setLastFound] = useState<Difference | null>(null);
  const isPlaying = game.phase === 'playing';
  const isOver = game.phase === 'finished' || game.phase === 'timeUp';
  const total = differencesInLevel(difficulty, game.levelNumber);
  const foundDifferences = game.level.differences.filter((difference) =>
    game.found.includes(difference.id)
  );

  useEffect(() => {
    if (!isPlaying) return;
    return startVisibleInterval(() => setGame((current) => tick(current)), ONE_SECOND_MILLISECONDS);
  }, [game.levelNumber, isPlaying]);

  const result = useMemo<GameResult | null>(() => {
    if (!isOver) return null;
    const won = game.phase === 'finished';
    return {
      headline: won
        ? t('play.spotTheDifference.winHeadline')
        : t('play.spotTheDifference.loseHeadline'),
      outcome: won ? 'win' : 'lose',
      summary: t('play.spotTheDifference.summary', { score: game.score }),
    };
  }, [game, isOver, t]);
  useMatchResult(result, onFinish);
  useEffect(() => {
    if (isOver) bestScore.submit(game.score);
  }, [bestScore, game.score, isOver]);

  const choose = (point: Point) => {
    if (!isPlaying) return;
    const outcome = pick(game, point);
    setGame(outcome.state);
    setHint(null);
    if (outcome.difference) {
      setLastFound(outcome.difference);
      return;
    }
    setLastFound(null);
    setMiss(point);
    later(() => setMiss(null), MISS_SHOWN_MILLISECONDS);
  };

  const askForHint = () => {
    const outcome = hintFor(game, Math.random);
    setGame(outcome.state);
    setHint(outcome.difference);
    setLastFound(null);
    later(() => setHint(null), HINT_SHOWN_MILLISECONDS);
  };

  // Keyboard players move a cross hair with the arrow keys and pick with Enter or Space.
  const handleKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const steps: Record<string, Point> = {
      ArrowDown: { x: 0, y: CURSOR_STEP },
      ArrowLeft: { x: -CURSOR_STEP, y: 0 },
      ArrowRight: { x: CURSOR_STEP, y: 0 },
      ArrowUp: { x: 0, y: -CURSOR_STEP },
    };
    const step = steps[event.key];
    if (step) {
      event.preventDefault();
      setCursor((current) => {
        const from = current ?? { x: SCENE_SIZE / 2, y: SCENE_SIZE / 2 };
        return {
          x: Math.min(SCENE_SIZE, Math.max(0, from.x + step.x)),
          y: Math.min(SCENE_SIZE, Math.max(0, from.y + step.y)),
        };
      });
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      choose(cursor ?? { x: SCENE_SIZE / 2, y: SCENE_SIZE / 2 });
    }
  };

  const status = (() => {
    if (game.phase === 'timeUp')
      return { text: t('play.spotTheDifference.timeUp'), tone: 'danger' as const };
    if (game.phase === 'levelWon')
      return { text: t('play.spotTheDifference.levelWon'), tone: 'success' as const };
    if (lastFound) return { text: t('play.spotTheDifference.found'), tone: 'success' as const };
    if (miss) {
      return {
        text: t('play.spotTheDifference.missed', { seconds: WRONG_CLICK_PENALTY_SECONDS }),
        tone: 'danger' as const,
      };
    }
    return { text: t('play.spotTheDifference.prompt'), tone: 'neutral' as const };
  })();

  const pictures: { name: PictureName; scene: Scene }[] = [
    { name: 'original', scene: game.level.original },
    { name: 'changed', scene: game.level.changed },
  ];

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{ label: t('play.spotTheDifference.score'), neutral: true, score: game.score }}
        middle={t('play.spotTheDifference.level', { level: game.levelNumber, total: LEVELS })}
        you={{
          label: t('play.spotTheDifference.remaining'),
          neutral: true,
          score: total - game.found.length,
        }}
      />
      <p
        className={`${styles.clock} ${isPlaying && game.secondsLeft <= LOW_TIME_SECONDS ? styles.clockLow : ''}`}
        role="timer"
      >
        {t('play.spotTheDifference.secondsLeft', { seconds: game.secondsLeft })}
      </p>

      {/* eslint-disable jsx-a11y/no-noninteractive-element-interactions, jsx-a11y/no-noninteractive-tabindex -- a keyboard cross hair needs a focusable application region */}
      <div
        aria-describedby={keyboardHelpId}
        aria-label={t('play.spotTheDifference.boardLabel')}
        className={styles.pictures}
        onKeyDown={handleKey}
        role="application"
        tabIndex={0}
      >
        {pictures.map((entry) => (
          <Picture
            cursor={entry.name === 'changed' ? cursor : null}
            found={foundDifferences}
            hint={hint}
            key={entry.name}
            label={
              entry.name === 'original'
                ? t('play.spotTheDifference.originalLabel')
                : t('play.spotTheDifference.changedLabel')
            }
            miss={miss}
            onPick={choose}
            scene={entry.scene}
          />
        ))}
      </div>
      {/* eslint-enable jsx-a11y/no-noninteractive-element-interactions, jsx-a11y/no-noninteractive-tabindex */}
      <p className={classNames(layout.hint, layout.keyboardHint)} id={keyboardHelpId}>
        {t('play.spotTheDifference.keyboardHelp')}
      </p>

      <StatusLine tone={status.tone}>{status.text}</StatusLine>

      <div className={styles.actions}>
        {game.phase === 'levelWon' ? (
          <Button
            onClick={() => {
              setCursor(null);
              setLastFound(null);
              setGame((current) => nextLevel(current, Math.random));
            }}
            ref={focusOnMount}
            variant="accent"
          >
            {game.levelNumber >= LEVELS
              ? t('play.spotTheDifference.seeResult')
              : t('play.spotTheDifference.nextLevel')}
          </Button>
        ) : (
          <Button disabled={!isPlaying} onClick={askForHint} variant="secondary">
            {t('play.spotTheDifference.hint', { seconds: HINT_PENALTY_SECONDS })}
          </Button>
        )}
      </div>
      <p className={layout.hint}>{t('play.spotTheDifference.best', { best: bestScore.best })}</p>
    </div>
  );
}

SpotTheDifference.displayName = 'SpotTheDifference';

export default SpotTheDifference;
