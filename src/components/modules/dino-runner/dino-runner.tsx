'use client';

import { useEffect, useRef, useState } from 'react';

import type { LevelGameProps } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import ArcadeCanvas from '@/components/molecules/arcade-canvas/arcade-canvas';
import Button from '@/components/molecules/button/button';
import { useT } from '@/libraries/contexts/i18n-context';
import { useArcadeRun } from '@/libraries/hooks/use-arcade-run';
import { useCanvasDrawing } from '@/libraries/hooks/use-canvas-drawing';
import { useGameLoop } from '@/libraries/hooks/use-game-loop';
import { useReducedMotion } from '@/libraries/hooks/use-reduced-motion';
import { useRunRandom } from '@/libraries/hooks/use-run-random';
import { useWindowKey } from '@/libraries/hooks/use-window-key';
import layout from '@/styles/layout.module.scss';

import {
  advance,
  DINO_X,
  DUCKING,
  FIELD_HEIGHT,
  FIELD_WIDTH,
  GROUND_Y,
  jump,
  newPlay,
  type Obstacle,
  type Play,
  RULES,
  scoreOf,
  setDucking,
  STANDING,
} from './dino-runner.logic';

const CANVAS_SCALE = 3;
const JUMP_KEYS = [' ', 'ArrowUp', 'w', 'W'];
const DUCK_KEYS = ['ArrowDown', 's', 'S'];
const STEP_SECONDS = 0.09;
const CLOUD_SPEED = 12;

const COLORS = {
  bird: ['--rose-500', '#ff5c9a'],
  cactus: ['--mint-500', '#21c08b'],
  dino: ['--sun-500', '#ffc21a'],
  eye: ['--ink-900', '#14112e'],
  ground: ['--color-border-strong', '#4a4590'],
  sky: ['--color-surface-sunken', '#181536'],
} as const;

type Palette = Record<keyof typeof COLORS, string>;

function DinoRunner({ difficulty, onFinish, seed }: LevelGameProps) {
  const { t } = useT();
  const random = useRunRandom(seed);
  const rules = RULES[difficulty];
  const reducedMotion = useReducedMotion();
  const canvas = useCanvasDrawing(COLORS, CANVAS_SCALE);
  const [firstPlay] = useState(() => newPlay());
  const play = useRef<Play>(firstPlay);
  const clock = useRef(0);
  const [score, setScore] = useState(0);
  const run = useArcadeRun({
    goal: rules.goal,
    onFinish,
    storageKey: `dino-runner:${difficulty}`,
  });
  const { phase } = run;

  const draw = () => {
    const scene = canvas.prepare();
    if (!scene) return;
    const { colors, context } = scene;
    const current = play.current;
    context.fillStyle = colors.sky;
    context.fillRect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);

    // Clouds are decoration, so they stay out of the picture under reduced motion.
    if (!reducedMotion) {
      context.fillStyle = colors.ground;
      for (const [startX, cloudY] of [
        [60, 40],
        [260, 64],
        [420, 30],
      ] as const) {
        const cloudX =
          (((startX - clock.current * CLOUD_SPEED) % (FIELD_WIDTH + 60)) + FIELD_WIDTH + 60) %
          (FIELD_WIDTH + 60);
        context.fillRect(cloudX - 30, cloudY, 36, 6);
        context.fillRect(cloudX - 22, cloudY - 5, 20, 6);
      }
    }

    context.fillStyle = colors.ground;
    context.fillRect(0, GROUND_Y, FIELD_WIDTH, 2);
    const dashSpacing = 40;
    const dashOffset = current.distance % dashSpacing;
    for (let dash = -1; dash < FIELD_WIDTH / dashSpacing + 1; dash++) {
      context.fillRect(dash * dashSpacing - dashOffset, GROUND_Y + 10, 14, 2);
    }

    const flapUp = Math.floor(clock.current / STEP_SECONDS) % 2 === 0;
    for (const obstacle of current.obstacles) drawObstacle(context, obstacle, colors, flapUp);

    const size = current.ducking ? DUCKING : STANDING;
    const dinoTop = GROUND_Y - current.height - size.height;
    context.fillStyle = colors.dino;
    context.fillRect(DINO_X, dinoTop + 4, size.width, size.height - 12);
    context.fillRect(DINO_X + size.width - 14, dinoTop, 14, 12);
    const grounded = current.height === 0;
    const legsApart =
      grounded && !reducedMotion && Math.floor(clock.current / STEP_SECONDS) % 2 === 0;
    context.fillRect(DINO_X + 4, GROUND_Y - 8 - current.height, 6, legsApart ? 8 : 5);
    context.fillRect(DINO_X + size.width - 12, GROUND_Y - 8 - current.height, 6, legsApart ? 5 : 8);
    context.fillStyle = colors.eye;
    context.fillRect(DINO_X + size.width - 6, dinoTop + 3, 3, 3);
  };

  useEffect(() => {
    draw();
  });

  const jumpNow = () => {
    if (phase === 'running') play.current = jump(play.current);
  };
  const duck = (ducking: boolean) => {
    if (phase === 'running') play.current = setDucking(play.current, ducking);
  };

  useWindowKey(
    'keydown',
    (event) => {
      if (JUMP_KEYS.includes(event.key)) {
        event.preventDefault();
        if (!event.repeat) jumpNow();
      } else if (DUCK_KEYS.includes(event.key)) {
        event.preventDefault();
        duck(true);
      }
    },
    { enabled: phase === 'running' }
  );
  useWindowKey(
    'keyup',
    (event) => {
      if (DUCK_KEYS.includes(event.key)) duck(false);
    },
    { enabled: phase === 'running' }
  );

  useGameLoop((deltaMs) => {
    const seconds = deltaMs / 1000;
    clock.current += seconds;
    const result = advance(play.current, seconds, rules, random);
    play.current = result.play;
    const current = scoreOf(result.play);
    if (current !== score) setScore(current);
    draw();
    if (result.crashed) {
      run.finish(current, (best) => t('play.dinoRunner.summary', { best, score: current }));
    }
  }, phase === 'running');

  const status =
    phase === 'over'
      ? {
          text: t('play.dinoRunner.crashed', { score }),
          tone: score >= rules.goal ? ('you' as const) : ('cpu' as const),
        }
      : {
          text:
            phase === 'ready'
              ? t('play.dinoRunner.ready', { goal: rules.goal })
              : t('play.dinoRunner.running'),
          tone: 'neutral' as const,
        };

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{ label: t('play.dinoRunner.best'), neutral: true, score: run.best }}
        you={{ label: t('play.dinoRunner.score'), score }}
      />
      <ArcadeCanvas
        canvasRef={canvas.canvasRef}
        controls={
          phase === 'running' ? (
            <>
              <Button icon="up" onClick={jumpNow} size="sm" variant="primary">
                {t('play.dinoRunner.jump')}
              </Button>
              <Button
                icon="down"
                onPointerCancel={() => duck(false)}
                onPointerDown={() => duck(true)}
                onPointerLeave={() => duck(false)}
                onPointerUp={() => duck(false)}
                size="sm"
                variant="secondary"
              >
                {t('play.dinoRunner.duck')}
              </Button>
            </>
          ) : undefined
        }
        fieldHeight={FIELD_HEIGHT}
        fieldWidth={FIELD_WIDTH}
        label={t('play.dinoRunner.fieldLabel')}
        onPause={run.pause}
        onPointerDown={jumpNow}
        onResume={run.resume}
        onStart={run.start}
        phase={phase}
        scale={CANVAS_SCALE}
      />
      <StatusLine tone={status.tone}>{status.text}</StatusLine>
    </div>
  );
}

function drawObstacle(
  context: CanvasRenderingContext2D,
  obstacle: Obstacle,
  palette: Palette,
  flapUp: boolean
) {
  const top = GROUND_Y - obstacle.bottom - obstacle.height;
  if (obstacle.kind.startsWith('bird')) {
    context.fillStyle = palette.bird;
    context.fillRect(obstacle.x + 6, top + 8, obstacle.width - 12, 9);
    context.fillRect(obstacle.x + obstacle.width - 8, top + 5, 8, 7);
    const wingTop = flapUp ? top : top + 14;
    context.fillRect(obstacle.x + 12, wingTop, 12, 8);
    return;
  }
  context.fillStyle = palette.cactus;
  const stems = obstacle.kind === 'cactus-group' ? 3 : 1;
  const stemWidth = obstacle.width / (stems * 2 - 1);
  for (let stem = 0; stem < stems; stem++) {
    const left = obstacle.x + stem * stemWidth * 2;
    const stemTop = stem === 1 ? top : top + 4;
    context.fillRect(left, stemTop, stemWidth, GROUND_Y - stemTop);
    if (obstacle.kind !== 'cactus-small')
      context.fillRect(left - 3, stemTop + 12, stemWidth + 6, 4);
  }
}

DinoRunner.displayName = 'DinoRunner';

export default DinoRunner;
