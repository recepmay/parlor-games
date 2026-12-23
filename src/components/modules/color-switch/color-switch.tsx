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
import { useRunRandom } from '@/libraries/hooks/use-run-random';
import { useWindowKey } from '@/libraries/hooks/use-window-key';
import layout from '@/styles/layout.module.scss';

import {
  advance,
  BALL_RADIUS,
  BARS,
  CENTER_X,
  COLOR_COUNT,
  CROSS,
  DOUBLE_RING,
  FIELD_HEIGHT,
  FIELD_WIDTH,
  jump,
  newPlay,
  type Obstacle,
  type Play,
  RING,
  RULES,
  SWITCHER_RADIUS,
} from './color-switch.logic';

const CANVAS_SCALE = 2;
const JUMP_KEYS = [' ', 'ArrowUp', 'w', 'W'];
const FULL_TURN = Math.PI * 2;
const SECTION_ANGLE = FULL_TURN / COLOR_COUNT;
const BALL_OUTLINE_WIDTH = 2;

const COLORS = {
  cobalt: ['--cobalt-500', '#4d7cff'],
  mint: ['--mint-500', '#21c08b'],
  outline: ['--ink-900', '#14112e'],
  rose: ['--rose-500', '#ff5c9a'],
  sky: ['--color-surface-sunken', '#181536'],
  sun: ['--sun-500', '#ffc21a'],
} as const;

type Palette = Record<keyof typeof COLORS, string>;

/** The four colours in the order the game numbers them. */
const sectionColors = (palette: Palette) => [
  palette.cobalt,
  palette.mint,
  palette.sun,
  palette.rose,
];

function ColorSwitch({ difficulty, onFinish, seed }: LevelGameProps) {
  const { t } = useT();
  const random = useRunRandom(seed);
  const rules = RULES[difficulty];
  const canvas = useCanvasDrawing(COLORS, CANVAS_SCALE);
  const [firstPlay] = useState(() => newPlay(rules, random));
  const play = useRef<Play>(firstPlay);
  const [score, setScore] = useState(0);
  const [crashed, setCrashed] = useState(false);
  const run = useArcadeRun({
    goal: rules.goal,
    onFinish,
    storageKey: `color-switch:${difficulty}`,
  });
  const { phase } = run;

  const draw = () => {
    const scene = canvas.prepare();
    if (!scene) return;
    const { colors, context } = scene;
    const current = play.current;
    const quarters = sectionColors(colors);
    context.fillStyle = colors.sky;
    context.fillRect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);
    for (const obstacle of current.obstacles) {
      drawObstacle(context, obstacle, obstacle.y - current.cameraTop, quarters);
      if (!obstacle.switcherTaken)
        drawSwitcher(context, obstacle.switcherY - current.cameraTop, quarters);
    }
    const ballCenterY = current.ballY - current.cameraTop;
    context.fillStyle = quarters[current.color] as string;
    context.strokeStyle = colors.outline;
    context.lineWidth = BALL_OUTLINE_WIDTH;
    context.beginPath();
    context.arc(CENTER_X, ballCenterY, BALL_RADIUS, 0, FULL_TURN);
    context.fill();
    context.stroke();
  };

  useEffect(() => {
    draw();
  });

  const jumpNow = () => {
    if (phase === 'running') play.current = jump(play.current);
  };

  useWindowKey(
    'keydown',
    (event) => {
      if (!JUMP_KEYS.includes(event.key)) return;
      event.preventDefault();
      if (!event.repeat) jumpNow();
    },
    { enabled: phase === 'running' }
  );

  useGameLoop((deltaMs) => {
    const result = advance(play.current, deltaMs / 1000, rules, random);
    play.current = result.play;
    if (result.events.includes('passed')) setScore(result.play.score);
    draw();
    if (result.play.status === 'lost') {
      setCrashed(result.events.includes('crashed'));
      run.finish(result.play.score, (best) =>
        t('play.colorSwitch.summary', { best, score: result.play.score })
      );
    }
  }, phase === 'running');

  const status =
    phase === 'over'
      ? {
          text: t(crashed ? 'play.colorSwitch.crashed' : 'play.colorSwitch.fell', { score }),
          tone: score >= rules.goal ? ('you' as const) : ('cpu' as const),
        }
      : {
          text:
            phase === 'ready'
              ? t('play.colorSwitch.ready', { goal: rules.goal })
              : t('play.colorSwitch.running'),
          tone: 'neutral' as const,
        };

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{ label: t('play.colorSwitch.best'), neutral: true, score: run.best }}
        you={{ label: t('play.colorSwitch.score'), score }}
      />
      <ArcadeCanvas
        canvasRef={canvas.canvasRef}
        controls={
          phase === 'running' ? (
            <Button icon="up" onClick={jumpNow} size="sm" variant="primary">
              {t('play.colorSwitch.jump')}
            </Button>
          ) : undefined
        }
        fieldHeight={FIELD_HEIGHT}
        fieldWidth={FIELD_WIDTH}
        label={t('play.colorSwitch.fieldLabel')}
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

function drawBars(
  context: CanvasRenderingContext2D,
  centerY: number,
  offset: number,
  colors: string[]
) {
  const segmentWidth = FIELD_WIDTH / COLOR_COUNT;
  // Draw one extra segment on each side, so that the sliding bars always cover the whole width.
  for (let segment = -COLOR_COUNT; segment < COLOR_COUNT * 2; segment++) {
    const left = segment * segmentWidth + offset;
    const wrapped = ((left % FIELD_WIDTH) + FIELD_WIDTH) % FIELD_WIDTH;
    context.fillStyle = colors[((segment % COLOR_COUNT) + COLOR_COUNT) % COLOR_COUNT] as string;
    context.fillRect(wrapped, centerY - BARS.thickness / 2, segmentWidth, BARS.thickness);
    context.fillRect(
      wrapped - FIELD_WIDTH,
      centerY - BARS.thickness / 2,
      segmentWidth,
      BARS.thickness
    );
  }
}

function drawCross(
  context: CanvasRenderingContext2D,
  centerY: number,
  turned: number,
  colors: string[]
) {
  colors.forEach((color, arm) => {
    context.save();
    context.translate(CENTER_X, centerY);
    context.rotate(turned + arm * SECTION_ANGLE);
    context.fillStyle = color;
    context.fillRect(0, -CROSS.thickness / 2, CROSS.length, CROSS.thickness);
    context.restore();
  });
}

function drawObstacle(
  context: CanvasRenderingContext2D,
  obstacle: Obstacle,
  centerY: number,
  colors: string[]
) {
  switch (obstacle.kind) {
    case 'bars':
      drawBars(context, centerY, obstacle.angle, colors);
      break;
    case 'cross':
      drawCross(context, centerY, obstacle.angle, colors);
      break;
    case 'double-ring':
      drawRingSections(
        context,
        centerY,
        obstacle.angle,
        DOUBLE_RING.outer.radius,
        DOUBLE_RING.outer.thickness,
        colors
      );
      drawRingSections(
        context,
        centerY,
        -obstacle.angle,
        DOUBLE_RING.inner.radius,
        DOUBLE_RING.inner.thickness,
        colors
      );
      break;
    case 'ring':
      drawRingSections(context, centerY, obstacle.angle, RING.radius, RING.thickness, colors);
      break;
  }
}

function drawRingSections(
  context: CanvasRenderingContext2D,
  centerY: number,
  turned: number,
  radius: number,
  thickness: number,
  colors: string[]
) {
  context.lineWidth = thickness;
  colors.forEach((color, section) => {
    context.strokeStyle = color;
    context.beginPath();
    context.arc(
      CENTER_X,
      centerY,
      radius - thickness / 2,
      turned + section * SECTION_ANGLE,
      turned + (section + 1) * SECTION_ANGLE
    );
    context.stroke();
  });
}

function drawSwitcher(context: CanvasRenderingContext2D, centerY: number, colors: string[]) {
  colors.forEach((color, section) => {
    context.fillStyle = color;
    context.beginPath();
    context.moveTo(CENTER_X, centerY);
    context.arc(
      CENTER_X,
      centerY,
      SWITCHER_RADIUS,
      section * SECTION_ANGLE,
      (section + 1) * SECTION_ANGLE
    );
    context.closePath();
    context.fill();
  });
}

ColorSwitch.displayName = 'ColorSwitch';

export default ColorSwitch;
