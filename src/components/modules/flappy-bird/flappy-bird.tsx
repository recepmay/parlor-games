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
import { prepareContext, readCssColors } from '@/libraries/utilities/canvas';
import layout from '@/styles/layout.module.scss';

import {
  advance,
  BIRD_RADIUS,
  BIRD_X,
  FIELD_HEIGHT,
  FIELD_WIDTH,
  flap,
  GROUND_HEIGHT,
  newPlay,
  PIPE_WIDTH,
  type Play,
  RULES,
} from './flappy-bird.logic';

const CANVAS_SCALE = 3;
const FLAP_KEYS = [' ', 'ArrowUp', 'w', 'W'];
const PIPE_CAP_HEIGHT = 12;
const PIPE_CAP_OVERHANG = 3;
const WING_BEAT_SECONDS = 0.18;

const COLORS = {
  beak: ['--flame-500', '#ff7a45'],
  bird: ['--sun-500', '#ffc21a'],
  eye: ['--ink-900', '#14112e'],
  ground: ['--color-border-strong', '#4a4590'],
  pipe: ['--mint-500', '#21c08b'],
  pipeEdge: ['--mint-600', '#12946a'],
  sky: ['--color-surface-sunken', '#181536'],
} as const;

function FlappyBird({ difficulty, onFinish }: GameProps) {
  const { t } = useT();
  const rules = RULES[difficulty];
  const reducedMotion = useReducedMotion();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const colors = useRef<null | ReturnType<typeof readCssColors<typeof COLORS>>>(null);
  const [firstPlay] = useState(() => newPlay());
  const play = useRef<Play>(firstPlay);
  const clock = useRef(0);
  const [score, setScore] = useState(0);
  const run = useArcadeRun({
    goal: rules.goal,
    onFinish,
    storageKey: `flappy-bird:${difficulty}`,
  });
  const { phase } = run;

  const draw = () => {
    const context = prepareContext(canvasRef.current, CANVAS_SCALE);
    colors.current ??= readCssColors(COLORS);
    const palette = colors.current;
    if (!context) return;
    const { birdY, pipes } = play.current;
    context.fillStyle = palette.sky;
    context.fillRect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);

    for (const pipe of pipes) {
      const lowerTop = pipe.gapTop + pipe.gapSize;
      const lowerHeight = FIELD_HEIGHT - GROUND_HEIGHT - lowerTop;
      context.fillStyle = palette.pipe;
      context.fillRect(pipe.x, 0, PIPE_WIDTH, pipe.gapTop);
      context.fillRect(pipe.x, lowerTop, PIPE_WIDTH, lowerHeight);
      context.fillStyle = palette.pipeEdge;
      context.fillRect(
        pipe.x - PIPE_CAP_OVERHANG,
        pipe.gapTop - PIPE_CAP_HEIGHT,
        PIPE_WIDTH + PIPE_CAP_OVERHANG * 2,
        PIPE_CAP_HEIGHT
      );
      context.fillRect(
        pipe.x - PIPE_CAP_OVERHANG,
        lowerTop,
        PIPE_WIDTH + PIPE_CAP_OVERHANG * 2,
        PIPE_CAP_HEIGHT
      );
    }

    context.fillStyle = palette.ground;
    context.fillRect(0, FIELD_HEIGHT - GROUND_HEIGHT, FIELD_WIDTH, GROUND_HEIGHT);

    // The bird tilts with its speed. Reduced motion keeps it level and its wing still.
    const tilt = reducedMotion ? 0 : Math.max(-0.5, Math.min(1, play.current.velocity / 500));
    context.save();
    context.translate(BIRD_X, birdY);
    context.rotate(tilt);
    context.fillStyle = palette.bird;
    context.beginPath();
    context.arc(0, 0, BIRD_RADIUS, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = palette.beak;
    context.fillRect(BIRD_RADIUS - 2, -2, 8, 5);
    context.fillStyle = palette.eye;
    context.beginPath();
    context.arc(4, -4, 2.5, 0, Math.PI * 2);
    context.fill();
    const wingLift = reducedMotion ? 0 : Math.sin(clock.current / WING_BEAT_SECONDS) * 3;
    context.fillStyle = palette.beak;
    context.fillRect(-9, 1 + wingLift, 10, 4);
    context.restore();
  };

  useEffect(() => {
    draw();
  });

  const flapNow = () => {
    if (phase !== 'running') return;
    play.current = flap(play.current);
  };

  useWindowKey(
    'keydown',
    (event) => {
      if (!FLAP_KEYS.includes(event.key) || event.repeat) return;
      event.preventDefault();
      flapNow();
    },
    { enabled: phase === 'running' }
  );

  useGameLoop((deltaMs) => {
    const seconds = deltaMs / 1000;
    clock.current += seconds;
    const result = advance(play.current, seconds, rules);
    play.current = result.play;
    if (result.play.score !== score) setScore(result.play.score);
    draw();
    if (result.crashed) {
      run.finish(result.play.score, (best) =>
        t('play.flappyBird.summary', { best, score: result.play.score })
      );
    }
  }, phase === 'running');

  const startRun = () => {
    play.current = flap(newPlay());
    run.start();
  };

  const status =
    phase === 'over'
      ? {
          text: t('play.flappyBird.crashed', { score }),
          tone: score >= rules.goal ? ('you' as const) : ('cpu' as const),
        }
      : {
          text:
            phase === 'ready'
              ? t('play.flappyBird.ready', { goal: rules.goal })
              : t('play.flappyBird.flying'),
          tone: 'neutral' as const,
        };

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{ label: t('play.flappyBird.best'), neutral: true, score: run.best }}
        you={{ label: t('play.flappyBird.score'), score }}
      />
      <ArcadeCanvas
        canvasRef={canvasRef}
        controls={
          phase === 'running' ? (
            <Button icon="up" onClick={flapNow} size="sm" variant="primary">
              {t('play.flappyBird.flap')}
            </Button>
          ) : undefined
        }
        fieldHeight={FIELD_HEIGHT}
        fieldWidth={FIELD_WIDTH}
        label={t('play.flappyBird.fieldLabel')}
        onPause={run.pause}
        onPointerDown={flapNow}
        onResume={run.resume}
        onStart={startRun}
        phase={phase}
        scale={CANVAS_SCALE}
      />
      <StatusLine tone={status.tone}>{status.text}</StatusLine>
    </div>
  );
}

FlappyBird.displayName = 'FlappyBird';

export default FlappyBird;
