'use client';

import { useEffect, useRef, useState } from 'react';

import type { LevelGameProps } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import ArcadeCanvas from '@/components/molecules/arcade-canvas/arcade-canvas';
import Button from '@/components/molecules/button/button';
import { useT } from '@/libraries/contexts/i18n-context';
import { useReducedMotion } from '@/libraries/hooks/browser/use-reduced-motion';
import { useWindowKey } from '@/libraries/hooks/browser/use-window-key';
import { useArcadeRun } from '@/libraries/hooks/game/use-arcade-run';
import { useCanvasDrawing } from '@/libraries/hooks/game/use-canvas-drawing';
import { useGameLoop } from '@/libraries/hooks/game/use-game-loop';
import { useRunRandom } from '@/libraries/hooks/game/use-run-random';
import layout from '@/styles/layout.module.scss';

import {
  advance,
  DUCKING,
  FIELD_HEIGHT,
  FIELD_WIDTH,
  FOX_X,
  GROUND_Y,
  jump,
  newPlay,
  type Obstacle,
  type Play,
  RULES,
  scoreOf,
  setDucking,
  STANDING,
} from './desert-dash.logic';

const CANVAS_SCALE = 3;
const JUMP_KEYS = [' ', 'ArrowUp', 'w', 'W'];
const DUCK_KEYS = ['ArrowDown', 's', 'S'];
const STEP_SECONDS = 0.09;
const CLOUD_SPEED = 12;

const COLORS = {
  bird: ['--rose-500', '#ff5c9a'],
  eye: ['--ink-900', '#14112e'],
  fox: ['--flame-500', '#ff7a45'],
  ground: ['--color-border-strong', '#4a4590'],
  rock: ['--ink-500', '#9e9eb6'],
  sky: ['--color-surface-sunken', '#181536'],
  tip: ['--ink-950', '#f3f3f8'],
} as const;

type Palette = Record<keyof typeof COLORS, string>;

function DesertDash({ difficulty, onFinish, seed }: LevelGameProps) {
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
    storageKey: `desert-dash:${difficulty}`,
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
    const foxTop = GROUND_Y - current.height - size.height;
    context.fillStyle = colors.fox;
    // The bushy tail, the body and the head with its two big ears.
    context.beginPath();
    context.ellipse(FOX_X + 2, foxTop + size.height - 16, 9, 5, -0.5, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.roundRect(FOX_X + 2, foxTop + size.height - 20, size.width - 6, 14, 6);
    context.fill();
    const headX = FOX_X + size.width - 16;
    context.beginPath();
    context.moveTo(headX, foxTop + 3);
    context.lineTo(headX + 2, foxTop - 4);
    context.lineTo(headX + 6, foxTop + 2);
    context.lineTo(headX + 10, foxTop - 4);
    context.lineTo(headX + 11, foxTop + 4);
    context.lineTo(headX + 19, foxTop + 10);
    context.lineTo(headX + 9, foxTop + 14);
    context.lineTo(headX, foxTop + 14);
    context.closePath();
    context.fill();
    const grounded = current.height === 0;

    const legsApart =
      grounded && !reducedMotion && Math.floor(clock.current / STEP_SECONDS) % 2 === 0;

    context.fillRect(FOX_X + 4, GROUND_Y - 8 - current.height, 6, legsApart ? 8 : 5);
    context.fillRect(FOX_X + size.width - 12, GROUND_Y - 8 - current.height, 6, legsApart ? 5 : 8);
    context.fillStyle = colors.tip;
    context.beginPath();
    context.arc(FOX_X - 5, foxTop + size.height - 13, 3, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = colors.eye;
    context.fillRect(headX + 9, foxTop + 6, 2.5, 2.5);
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
      run.finish(current, (best) => t('play.desertDash.summary', { best, score: current }));
    }
  }, phase === 'running');

  const status =
    phase === 'over'
      ? {
          text: t('play.desertDash.crashed', { score }),
          tone: score >= rules.goal ? ('you' as const) : ('cpu' as const),
        }
      : {
          text:
            phase === 'ready'
              ? t('play.desertDash.ready', { goal: rules.goal })
              : t('play.desertDash.running'),
          tone: 'neutral' as const,
        };

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{ label: t('play.desertDash.best'), neutral: true, score: run.best }}
        you={{ label: t('play.desertDash.score'), score }}
      />

      <ArcadeCanvas
        canvasRef={canvas.canvasRef}
        controls={
          phase === 'running' ? (
            <>
              <Button icon="up" onClick={jumpNow} size="sm" variant="primary">
                {t('play.desertDash.jump')}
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
                {t('play.desertDash.duck')}
              </Button>
            </>
          ) : undefined
        }
        fieldHeight={FIELD_HEIGHT}
        fieldWidth={FIELD_WIDTH}
        label={t('play.desertDash.fieldLabel')}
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

  context.fillStyle = palette.rock;
  const stones = obstacle.kind === 'rock-group' ? 3 : 1;
  const stoneWidth = obstacle.width / (stones * 2 - 1);

  for (let stone = 0; stone < stones; stone++) {
    const left = obstacle.x + stone * stoneWidth * 2;
    const stoneTop = stone === 1 ? top : top + 4;
    context.beginPath();
    context.moveTo(left - 2, GROUND_Y);
    context.lineTo(left + stoneWidth * 0.2, stoneTop + 4);
    context.lineTo(left + stoneWidth * 0.6, stoneTop);
    context.lineTo(left + stoneWidth, stoneTop + 7);
    context.lineTo(left + stoneWidth + 2, GROUND_Y);
    context.closePath();
    context.fill();
  }
}

DesertDash.displayName = 'DesertDash';

export default DesertDash;
