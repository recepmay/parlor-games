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
import { useReducedMotion } from '@/libraries/hooks/use-reduced-motion';
import { useWindowKey } from '@/libraries/hooks/use-window-key';
import {
  capturePointer,
  pointerToField,
  prepareContext,
  readCssColors,
} from '@/libraries/utilities/canvas';
import { freshSeed } from '@/libraries/utilities/seeded-random';
import layout from '@/styles/layout.module.scss';

import {
  advance,
  type Direction,
  FIELD_HEIGHT,
  FIELD_WIDTH,
  newPlay,
  PLATFORM_HEIGHT,
  type Play,
  PLAYER,
  RULES,
} from './endless-jumper.logic';

const CANVAS_SCALE = 3;
const DIRECTION_BY_KEY: Record<string, Direction> = {
  a: -1,
  A: -1,
  ArrowLeft: -1,
  ArrowRight: 1,
  d: 1,
  D: 1,
};
const LEG_STRETCH_PIXELS = 5;

const COLORS = {
  crumbling: ['--flame-500', '#ff7a45'],
  crumblingEdge: ['--flame-600', '#d9531f'],
  eye: ['--ink-900', '#14112e'],
  moving: ['--grape-500', '#8b5cf6'],
  platform: ['--mint-500', '#21c08b'],
  platformEdge: ['--mint-600', '#12946a'],
  player: ['--sun-500', '#ffc21a'],
  sky: ['--color-surface-sunken', '#181536'],
} as const;

function EndlessJumper({ difficulty, onFinish }: GameProps) {
  const { t } = useT();
  const rules = RULES[difficulty];
  const reducedMotion = useReducedMotion();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const colors = useRef<null | ReturnType<typeof readCssColors<typeof COLORS>>>(null);
  const [firstPlay] = useState(() => newPlay(freshSeed(), rules));
  const play = useRef<Play>(firstPlay);
  const keyDirection = useRef<Direction>(0);
  const touchDirection = useRef<Direction>(0);
  const [height, setHeight] = useState(0);
  const run = useArcadeRun({
    goal: rules.goal,
    onFinish,
    storageKey: `endless-jumper:${difficulty}`,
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

    for (const platform of current.platforms) {
      const top = platform.y - current.cameraY;
      if (platform.kind === 'crumbling') {
        // Crumbling platforms are cracked in the middle, so they differ by more than colour.
        context.fillStyle = palette.crumbling;
        context.fillRect(platform.x, top, platform.width, PLATFORM_HEIGHT);
        context.fillStyle = palette.crumblingEdge;
        context.fillRect(platform.x + platform.width / 2 - 2, top, 4, PLATFORM_HEIGHT);
        continue;
      }
      context.fillStyle = platform.kind === 'moving' ? palette.moving : palette.platform;
      context.fillRect(platform.x, top, platform.width, PLATFORM_HEIGHT);
      context.fillStyle = palette.platformEdge;
      context.fillRect(platform.x, top + PLATFORM_HEIGHT - 3, platform.width, 3);
      if (platform.kind === 'moving') {
        // Arrows on both ends show that the platform slides.
        context.fillStyle = palette.sky;
        context.fillRect(platform.x + 6, top + 5, 6, 2);
        context.fillRect(platform.x + platform.width - 12, top + 5, 6, 2);
      }
    }

    // The player stretches a little while rising. Reduced motion keeps it still.
    const stretch = reducedMotion ? 0 : current.velocityY < 0 ? LEG_STRETCH_PIXELS : 0;
    const playerTop = current.playerY - current.cameraY - PLAYER.height / 2 - stretch / 2;
    const playerLeft = current.playerX - PLAYER.width / 2;
    context.fillStyle = palette.player;
    context.fillRect(playerLeft, playerTop, PLAYER.width, PLAYER.height + stretch);
    context.fillStyle = palette.eye;
    context.fillRect(playerLeft + 6, playerTop + 7, 4, 4);
    context.fillRect(playerLeft + PLAYER.width - 10, playerTop + 7, 4, 4);

    // A player who is partly past a side is also drawn on the other side.
    const overhang =
      current.playerX < PLAYER.width / 2
        ? FIELD_WIDTH
        : current.playerX > FIELD_WIDTH - PLAYER.width / 2
          ? -FIELD_WIDTH
          : 0;
    if (overhang !== 0) {
      context.fillStyle = palette.player;
      context.fillRect(playerLeft + overhang, playerTop, PLAYER.width, PLAYER.height + stretch);
    }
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
      keyDirection.current = sideways;
    },
    { enabled: phase === 'running' }
  );
  useWindowKey(
    'keyup',
    (event) => {
      const sideways = DIRECTION_BY_KEY[event.key];
      if (sideways !== undefined && sideways === keyDirection.current) keyDirection.current = 0;
    },
    { enabled: phase === 'running' }
  );

  /** Holding the left half of the field goes left, and the right half goes right. */
  const holdSide = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (phase !== 'running') return;
    const { x: fieldX } = pointerToField(event, event.currentTarget, FIELD_WIDTH, FIELD_HEIGHT);
    touchDirection.current = fieldX < FIELD_WIDTH / 2 ? -1 : 1;
  };
  const releaseSide = () => {
    touchDirection.current = 0;
  };

  useGameLoop((deltaMs) => {
    const direction = keyDirection.current || touchDirection.current;
    const step = advance(play.current, deltaMs / 1000, rules, direction);
    play.current = step.play;
    if (step.play.height !== height) setHeight(step.play.height);
    draw();
    if (step.isOver) {
      const reached = step.play.height;
      run.finish(reached, (best) => t('play.endlessJumper.summary', { best, height: reached }));
    }
  }, phase === 'running');

  const status =
    phase === 'over'
      ? {
          text: t('play.endlessJumper.fell', { height }),
          tone: height >= rules.goal ? ('you' as const) : ('cpu' as const),
        }
      : {
          text:
            phase === 'ready'
              ? t('play.endlessJumper.ready', { goal: rules.goal })
              : t('play.endlessJumper.playing'),
          tone: 'neutral' as const,
        };

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{ label: t('play.endlessJumper.best'), neutral: true, score: run.best }}
        you={{ label: t('play.endlessJumper.height'), score: height }}
      />
      <ArcadeCanvas
        canvasRef={canvasRef}
        controls={
          phase === 'running' ? (
            <>
              <Button
                icon="back"
                onPointerCancel={releaseSide}
                onPointerDown={() => {
                  touchDirection.current = -1;
                }}
                onPointerLeave={releaseSide}
                onPointerUp={releaseSide}
                size="sm"
                variant="secondary"
              >
                {t('play.endlessJumper.left')}
              </Button>
              <Button
                icon="next"
                iconAfter
                onPointerCancel={releaseSide}
                onPointerDown={() => {
                  touchDirection.current = 1;
                }}
                onPointerLeave={releaseSide}
                onPointerUp={releaseSide}
                size="sm"
                variant="secondary"
              >
                {t('play.endlessJumper.right')}
              </Button>
            </>
          ) : undefined
        }
        fieldHeight={FIELD_HEIGHT}
        fieldWidth={FIELD_WIDTH}
        label={t('play.endlessJumper.fieldLabel')}
        onPause={run.pause}
        onPointerCancel={releaseSide}
        onPointerDown={(event) => {
          capturePointer(event);
          holdSide(event);
        }}
        onPointerMove={(event) => {
          if (event.buttons > 0 || event.pointerType === 'touch') holdSide(event);
        }}
        onPointerUp={releaseSide}
        onResume={run.resume}
        onStart={run.start}
        phase={phase}
        scale={CANVAS_SCALE}
      />
      <StatusLine tone={status.tone}>{status.text}</StatusLine>
    </div>
  );
}

EndlessJumper.displayName = 'EndlessJumper';

export default EndlessJumper;
