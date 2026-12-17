'use client';

import { useEffect, useRef, useState } from 'react';

import type { GameProps } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import ArcadeCanvas from '@/components/molecules/arcade-canvas/arcade-canvas';
import Button from '@/components/molecules/button/button';
import { useT } from '@/libraries/contexts/i18n-context';
import { useArcadeRun } from '@/libraries/hooks/use-arcade-run';
import { useGameLoop } from '@/libraries/hooks/use-game-loop';
import { useWindowKey } from '@/libraries/hooks/use-window-key';
import { pointerToField, prepareContext, readCssColors } from '@/libraries/utilities/canvas';
import { freshSeed } from '@/libraries/utilities/seeded-random';
import layout from '@/styles/layout.module.scss';

import {
  advance,
  BASKET,
  type Direction,
  FIELD_HEIGHT,
  FIELD_WIDTH,
  ITEM_RADIUS,
  moveBasketTo,
  newPlay,
  type Play,
  RULES,
  STARTING_LIVES,
} from './catch-it.logic';

const CANVAS_SCALE = 3;
const DIRECTION_BY_KEY: Record<string, Direction> = {
  a: -1,
  A: -1,
  ArrowLeft: -1,
  ArrowRight: 1,
  d: 1,
  D: 1,
};

const COLORS = {
  apple: ['--crimson-500', '#e5384f'],
  basket: ['--color-you', '#3556ff'],
  basketRim: ['--color-text', '#ffffff'],
  bomb: ['--color-text-muted', '#b4b0e0'],
  bombFuse: ['--flame-500', '#ff7a45'],
  bombMark: ['--color-surface', '#0e0c24'],
  leaf: ['--mint-500', '#21c08b'],
  sky: ['--color-surface-sunken', '#181536'],
  star: ['--sun-500', '#ffc21a'],
} as const;

const STAR_POINTS = 5;

function CatchIt({ difficulty, onFinish }: GameProps) {
  const { t } = useT();
  const rules = RULES[difficulty];
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const colors = useRef<null | ReturnType<typeof readCssColors<typeof COLORS>>>(null);
  const [firstPlay] = useState(() => newPlay(freshSeed()));
  const play = useRef<Play>(firstPlay);
  const direction = useRef<Direction>(0);
  const [hud, setHud] = useState({ lives: STARTING_LIVES, score: 0 });
  const run = useArcadeRun({
    goal: rules.goal,
    onFinish,
    storageKey: `catch-it:${difficulty}`,
  });
  const { phase } = run;

  const draw = () => {
    const context = prepareContext(canvasRef.current, CANVAS_SCALE);
    colors.current ??= readCssColors(COLORS);
    const palette = colors.current;
    if (!context) return;
    const current = play.current;
    context.fillStyle = palette.sky;
    context.fillRect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);

    for (const item of current.items) {
      if (item.kind === 'star') {
        context.fillStyle = palette.star;
        context.beginPath();
        for (let point = 0; point < STAR_POINTS * 2; point++) {
          const radius = point % 2 === 0 ? ITEM_RADIUS + 2 : (ITEM_RADIUS + 2) / 2;
          const angle = (point * Math.PI) / STAR_POINTS - Math.PI / 2;
          context.lineTo(item.x + Math.cos(angle) * radius, item.y + Math.sin(angle) * radius);
        }
        context.closePath();
        context.fill();
        continue;
      }
      context.fillStyle = item.kind === 'apple' ? palette.apple : palette.bomb;
      context.beginPath();
      context.arc(item.x, item.y, ITEM_RADIUS, 0, Math.PI * 2);
      context.fill();
      if (item.kind === 'apple') {
        // A small leaf on top makes the apple different from a bomb without relying on colour.
        context.fillStyle = palette.leaf;
        context.fillRect(item.x + 1, item.y - ITEM_RADIUS - 3, 6, 4);
        continue;
      }
      // A bomb is pale with a dark cross and a fuse.
      context.strokeStyle = palette.bombMark;
      context.lineWidth = 3;
      const mark = ITEM_RADIUS / 2;
      context.beginPath();
      context.moveTo(item.x - mark, item.y - mark);
      context.lineTo(item.x + mark, item.y + mark);
      context.moveTo(item.x + mark, item.y - mark);
      context.lineTo(item.x - mark, item.y + mark);
      context.stroke();
      context.fillStyle = palette.bombFuse;
      context.fillRect(item.x - 1.5, item.y - ITEM_RADIUS - 5, 3, 6);
    }

    // The basket is wider at the top, with a pale rim.
    const basketLeft = current.basketX - BASKET.width / 2;
    const taper = 8;
    context.fillStyle = palette.basket;
    context.beginPath();
    context.moveTo(basketLeft, BASKET.y);
    context.lineTo(basketLeft + BASKET.width, BASKET.y);
    context.lineTo(basketLeft + BASKET.width - taper, BASKET.y + BASKET.height);
    context.lineTo(basketLeft + taper, BASKET.y + BASKET.height);
    context.closePath();
    context.fill();
    context.fillStyle = palette.basketRim;
    context.fillRect(basketLeft, BASKET.y, BASKET.width, 4);
  };

  useEffect(() => {
    draw();
  });

  useWindowKey(
    'keydown',
    (event) => {
      const sideways = DIRECTION_BY_KEY[event.key];
      if (sideways === undefined) return;
      event.preventDefault();
      direction.current = sideways;
    },
    { enabled: phase === 'running' }
  );
  useWindowKey(
    'keyup',
    (event) => {
      const sideways = DIRECTION_BY_KEY[event.key];
      if (sideways !== undefined && sideways === direction.current) direction.current = 0;
    },
    { enabled: phase === 'running' }
  );

  const steerWithPointer = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (phase !== 'running') return;
    const { x: fieldX } = pointerToField(event, event.currentTarget, FIELD_WIDTH, FIELD_HEIGHT);
    play.current = moveBasketTo(play.current, fieldX);
  };

  useGameLoop((deltaMs) => {
    const step = advance(play.current, deltaMs / 1000, rules, direction.current);
    play.current = step.play;
    const { lives, score } = step.play;
    if (lives !== hud.lives || score !== hud.score) setHud({ lives, score });
    draw();
    if (step.isOver) {
      run.finish(score, (best) => t('play.catchIt.summary', { best, score }));
    }
  }, phase === 'running');

  const setDirection = (value: Direction) => {
    direction.current = value;
  };

  const status =
    phase === 'over'
      ? {
          text: t('play.catchIt.over', { score: hud.score }),
          tone: hud.score >= rules.goal ? ('you' as const) : ('cpu' as const),
        }
      : {
          text:
            phase === 'ready'
              ? t('play.catchIt.ready', { goal: rules.goal })
              : t('play.catchIt.playing'),
          tone: 'neutral' as const,
        };

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{ label: t('play.catchIt.lives'), neutral: true, score: hud.lives }}
        middle={t('play.catchIt.best', { best: run.best ?? 0 })}
        you={{ label: t('play.catchIt.score'), score: hud.score }}
      />
      <ArcadeCanvas
        canvasRef={canvasRef}
        controls={
          phase === 'running' ? (
            <>
              <Button
                icon="back"
                onPointerCancel={() => setDirection(0)}
                onPointerDown={() => setDirection(-1)}
                onPointerLeave={() => setDirection(0)}
                onPointerUp={() => setDirection(0)}
                size="sm"
                variant="secondary"
              >
                {t('play.catchIt.left')}
              </Button>
              <Button
                icon="next"
                iconAfter
                onPointerCancel={() => setDirection(0)}
                onPointerDown={() => setDirection(1)}
                onPointerLeave={() => setDirection(0)}
                onPointerUp={() => setDirection(0)}
                size="sm"
                variant="secondary"
              >
                {t('play.catchIt.right')}
              </Button>
            </>
          ) : undefined
        }
        fieldHeight={FIELD_HEIGHT}
        fieldWidth={FIELD_WIDTH}
        label={t('play.catchIt.fieldLabel')}
        onPause={run.pause}
        onPointerDown={steerWithPointer}
        onPointerMove={(event) => {
          if (event.pointerType === 'mouse' || event.buttons > 0) steerWithPointer(event);
        }}
        onResume={run.resume}
        onStart={run.start}
        phase={phase}
        scale={CANVAS_SCALE}
      />
      <StatusLine tone={status.tone}>{status.text}</StatusLine>
    </div>
  );
}

CatchIt.displayName = 'CatchIt';

export default CatchIt;
