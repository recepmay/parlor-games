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
import { capturePointer } from '@/libraries/utilities/browser/canvas';
import layout from '@/styles/layout.module.scss';

import {
  advance,
  BAR_WIDTH,
  distanceOf,
  FIELD_HEIGHT,
  FIELD_WIDTH,
  HELICOPTER_HEIGHT,
  HELICOPTER_WIDTH,
  HELICOPTER_X,
  newPlay,
  type Play,
  RULES,
  SEGMENT_WIDTH,
  setHolding,
} from './helicopter-escape.logic';

const CANVAS_SCALE = 2;
const RISE_KEYS = [' ', 'ArrowUp', 'w', 'W'];
const ROTOR_SPIN_SECONDS = 0.04;
const ROTOR_LENGTH = 26;
const TAIL_LENGTH = 22;
const SKID_OFFSET = 4;

const COLORS = {
  bar: ['--flame-500', '#ff7a45'],
  body: ['--sun-500', '#ffc21a'],
  outline: ['--ink-900', '#14112e'],
  sky: ['--color-surface-sunken', '#181536'],
  wall: ['--color-border-strong', '#4a4590'],
} as const;

type Palette = Record<keyof typeof COLORS, string>;

function drawCave(context: CanvasRenderingContext2D, play: Play, colors: Palette) {
  context.fillStyle = colors.wall;
  context.fillRect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);
  context.fillStyle = colors.sky;
  context.beginPath();
  play.segments.forEach((segment, offset) => {
    const left = (play.firstSegmentIndex + offset) * SEGMENT_WIDTH - play.scroll;
    if (offset === 0) context.moveTo(left, segment.ceiling);
    else context.lineTo(left, segment.ceiling);
  });

  for (let offset = play.segments.length - 1; offset >= 0; offset--) {
    const left = (play.firstSegmentIndex + offset) * SEGMENT_WIDTH - play.scroll;
    context.lineTo(left, (play.segments[offset] as { floor: number }).floor);
  }

  context.closePath();
  context.fill();
}

function drawHelicopter(
  context: CanvasRenderingContext2D,
  play: Play,
  colors: Palette,
  rotorScale: number
) {
  const left = HELICOPTER_X - HELICOPTER_WIDTH / 2;
  const top = play.helicopterY - HELICOPTER_HEIGHT / 2;
  context.fillStyle = colors.body;
  context.strokeStyle = colors.outline;
  context.lineWidth = 2;
  context.beginPath();
  context.roundRect(left + 8, top, HELICOPTER_WIDTH - 8, HELICOPTER_HEIGHT, 6);
  context.fill();
  context.stroke();
  context.beginPath();
  context.moveTo(left + 8, top + HELICOPTER_HEIGHT / 2);
  context.lineTo(left + 8 - TAIL_LENGTH / 2, top + HELICOPTER_HEIGHT / 2 - 2);
  context.stroke();
  context.beginPath();
  context.moveTo(left + 8 - TAIL_LENGTH / 2, top + HELICOPTER_HEIGHT / 2 - 6);
  context.lineTo(left + 8 - TAIL_LENGTH / 2, top + HELICOPTER_HEIGHT / 2 + 2);
  context.stroke();
  context.beginPath();
  context.moveTo(HELICOPTER_X, top);
  context.lineTo(HELICOPTER_X, top - SKID_OFFSET);
  context.moveTo(HELICOPTER_X - ROTOR_LENGTH * rotorScale, top - SKID_OFFSET);
  context.lineTo(HELICOPTER_X + ROTOR_LENGTH * rotorScale, top - SKID_OFFSET);
  context.stroke();
}

function HelicopterEscape({ difficulty, onFinish, seed }: LevelGameProps) {
  const { t } = useT();
  const random = useRunRandom(seed);
  const rules = RULES[difficulty];
  const reducedMotion = useReducedMotion();
  const canvas = useCanvasDrawing(COLORS, CANVAS_SCALE);
  const [firstPlay] = useState(() => newPlay(rules, random));
  const play = useRef<Play>(firstPlay);
  const clock = useRef(0);
  const [distance, setDistance] = useState(0);

  const run = useArcadeRun({
    goal: rules.goal,
    onFinish,
    storageKey: `helicopter-escape:${difficulty}`,
  });

  const { phase } = run;

  const draw = () => {
    const scene = canvas.prepare();
    if (!scene) return;
    const { colors, context } = scene;
    drawCave(context, play.current, colors);
    context.fillStyle = colors.bar;

    for (const bar of play.current.bars) {
      context.fillRect(bar.x - play.current.scroll, bar.y, BAR_WIDTH, bar.height);
    }

    const rotorScale = reducedMotion ? 1 : Math.abs(Math.cos(clock.current / ROTOR_SPIN_SECONDS));
    drawHelicopter(context, play.current, colors, rotorScale);
  };

  useEffect(() => {
    draw();
  });

  // Letting go of the controls when the game stops, so that resuming never starts with the helicopter climbing.
  useEffect(() => {
    if (phase !== 'running') play.current = setHolding(play.current, false);
  }, [phase]);

  const hold = (holding: boolean) => {
    if (phase === 'running') play.current = setHolding(play.current, holding);
  };

  useWindowKey(
    'keydown',
    (event) => {
      if (!RISE_KEYS.includes(event.key)) return;
      event.preventDefault();
      hold(true);
    },
    { enabled: phase === 'running' }
  );
  useWindowKey(
    'keyup',
    (event) => {
      if (RISE_KEYS.includes(event.key)) hold(false);
    },
    { enabled: phase === 'running' }
  );

  useGameLoop((deltaMs) => {
    clock.current += deltaMs / 1000;
    const result = advance(play.current, deltaMs / 1000, rules, random);
    play.current = result.play;
    const metres = distanceOf(result.play);
    setDistance(metres);
    draw();

    if (result.play.status === 'lost' || metres >= rules.goal) {
      run.finish(metres, (best) => t('play.helicopterEscape.summary', { best, distance: metres }));
    }
  }, phase === 'running');

  const status =
    phase === 'over'
      ? {
          text: t(
            distance >= rules.goal
              ? 'play.helicopterEscape.escaped'
              : 'play.helicopterEscape.crashed',
            { distance }
          ),
          tone: distance >= rules.goal ? ('you' as const) : ('cpu' as const),
        }
      : {
          text:
            phase === 'ready'
              ? t('play.helicopterEscape.ready', { goal: rules.goal })
              : t('play.helicopterEscape.running'),
          tone: 'neutral' as const,
        };

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{
          label: t('play.helicopterEscape.best'),
          neutral: true,
          score: t('play.helicopterEscape.meters', { distance: run.best }),
        }}
        you={{
          label: t('play.helicopterEscape.distanceLabel'),
          score: t('play.helicopterEscape.meters', { distance }),
        }}
      />

      <ArcadeCanvas
        canvasRef={canvas.canvasRef}
        controls={
          phase === 'running' ? (
            <Button
              icon="up"
              onPointerCancel={() => hold(false)}
              onPointerDown={() => hold(true)}
              onPointerLeave={() => hold(false)}
              onPointerUp={() => hold(false)}
              size="sm"
              variant="primary"
            >
              {t('play.helicopterEscape.rise')}
            </Button>
          ) : undefined
        }
        fieldHeight={FIELD_HEIGHT}
        fieldWidth={FIELD_WIDTH}
        label={t('play.helicopterEscape.fieldLabel')}
        onPause={run.pause}
        onPointerCancel={() => hold(false)}
        onPointerDown={(event) => {
          capturePointer(event);
          hold(true);
        }}
        onPointerUp={() => hold(false)}
        onResume={run.resume}
        onStart={run.start}
        phase={phase}
        scale={CANVAS_SCALE}
      />

      <StatusLine tone={status.tone}>{status.text}</StatusLine>
    </div>
  );
}

HelicopterEscape.displayName = 'HelicopterEscape';

export default HelicopterEscape;
