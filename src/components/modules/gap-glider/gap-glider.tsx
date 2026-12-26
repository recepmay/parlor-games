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
  FIELD_HEIGHT,
  FIELD_WIDTH,
  GLIDER_RADIUS,
  GLIDER_X,
  GROUND_HEIGHT,
  lift,
  newPlay,
  PILLAR_WIDTH,
  type Play,
  RULES,
} from './gap-glider.logic';

const CANVAS_SCALE = 3;
const LIFT_KEYS = [' ', 'ArrowUp', 'w', 'W'];
const STONE_HEIGHT = 18;

const COLORS = {
  fold: ['--cobalt-300', '#8db4ff'],
  glider: ['--ink-900', '#e5e5ed'],
  ground: ['--color-border-strong', '#4a4590'],
  pillar: ['--grape-500', '#8b5cf6'],
  pillarJoint: ['--grape-600', '#663bb6'],
  sky: ['--color-surface-sunken', '#181536'],
} as const;

function GapGlider({ difficulty, onFinish, seed }: LevelGameProps) {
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
    storageKey: `gap-glider:${difficulty}`,
  });

  const { phase } = run;

  const draw = () => {
    const scene = canvas.prepare();
    if (!scene) return;
    const { colors: palette, context } = scene;
    const { gliderY, pillars } = play.current;
    context.fillStyle = palette.sky;
    context.fillRect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);

    for (const pillar of pillars) {
      const lowerTop = pillar.gapTop + pillar.gapSize;
      const groundTop = FIELD_HEIGHT - GROUND_HEIGHT;
      context.fillStyle = palette.pillar;
      context.fillRect(pillar.x, 0, PILLAR_WIDTH, pillar.gapTop);
      context.fillRect(pillar.x, lowerTop, PILLAR_WIDTH, groundTop - lowerTop);
      context.fillStyle = palette.pillarJoint;

      // The joints between the stones, counted from the gap.
      for (let joint = pillar.gapTop - STONE_HEIGHT; joint > 0; joint -= STONE_HEIGHT) {
        context.fillRect(pillar.x, joint, PILLAR_WIDTH, 2);
      }

      for (let joint = lowerTop + STONE_HEIGHT; joint < groundTop; joint += STONE_HEIGHT) {
        context.fillRect(pillar.x, joint, PILLAR_WIDTH, 2);
      }
    }

    context.fillStyle = palette.ground;
    context.fillRect(0, FIELD_HEIGHT - GROUND_HEIGHT, FIELD_WIDTH, GROUND_HEIGHT);

    // The paper plane tilts with its speed. Reduced motion keeps it level.
    const tilt = reducedMotion ? 0 : Math.max(-0.5, Math.min(1, play.current.velocity / 500));
    context.save();
    context.translate(GLIDER_X, gliderY);
    context.rotate(tilt);
    context.fillStyle = palette.glider;
    context.beginPath();
    context.moveTo(GLIDER_RADIUS + 5, 0);
    context.lineTo(-GLIDER_RADIUS - 2, -GLIDER_RADIUS);
    context.lineTo(-GLIDER_RADIUS / 2, 0);
    context.closePath();
    context.fill();
    context.fillStyle = palette.fold;
    context.beginPath();
    context.moveTo(GLIDER_RADIUS + 5, 0);
    context.lineTo(-GLIDER_RADIUS / 2, 0);
    context.lineTo(-GLIDER_RADIUS + 1, GLIDER_RADIUS - 2);
    context.closePath();
    context.fill();
    context.restore();
  };

  useEffect(() => {
    draw();
  });

  const liftNow = () => {
    if (phase !== 'running') return;
    play.current = lift(play.current);
  };

  useWindowKey(
    'keydown',
    (event) => {
      if (!LIFT_KEYS.includes(event.key) || event.repeat) return;
      event.preventDefault();
      liftNow();
    },
    { enabled: phase === 'running' }
  );

  useGameLoop((deltaMs) => {
    const seconds = deltaMs / 1000;
    clock.current += seconds;
    const result = advance(play.current, seconds, rules, random);
    play.current = result.play;
    if (result.play.score !== score) setScore(result.play.score);
    draw();

    if (result.crashed) {
      run.finish(result.play.score, (best) =>
        t('play.gapGlider.summary', { best, score: result.play.score })
      );
    }
  }, phase === 'running');

  const startRun = () => {
    play.current = lift(newPlay());
    run.start();
  };

  const status =
    phase === 'over'
      ? {
          text: t('play.gapGlider.crashed', { score }),
          tone: score >= rules.goal ? ('you' as const) : ('cpu' as const),
        }
      : {
          text:
            phase === 'ready'
              ? t('play.gapGlider.ready', { goal: rules.goal })
              : t('play.gapGlider.flying'),
          tone: 'neutral' as const,
        };

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{ label: t('play.gapGlider.best'), neutral: true, score: run.best }}
        you={{ label: t('play.gapGlider.score'), score }}
      />

      <ArcadeCanvas
        canvasRef={canvas.canvasRef}
        controls={
          phase === 'running' ? (
            <Button icon="up" onClick={liftNow} size="sm" variant="primary">
              {t('play.gapGlider.lift')}
            </Button>
          ) : undefined
        }
        fieldHeight={FIELD_HEIGHT}
        fieldWidth={FIELD_WIDTH}
        label={t('play.gapGlider.fieldLabel')}
        onPause={run.pause}
        onPointerDown={liftNow}
        onResume={run.resume}
        onStart={startRun}
        phase={phase}
        scale={CANVAS_SCALE}
      />

      <StatusLine tone={status.tone}>{status.text}</StatusLine>
    </div>
  );
}

GapGlider.displayName = 'GapGlider';

export default GapGlider;
