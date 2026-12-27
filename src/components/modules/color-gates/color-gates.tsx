'use client';

import { useEffect, useRef, useState } from 'react';

import type { LevelGameProps } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import ArcadeCanvas from '@/components/molecules/arcade-canvas/arcade-canvas';
import Button from '@/components/molecules/button/button';
import { useT } from '@/libraries/contexts/i18n-context';
import { useWindowKey } from '@/libraries/hooks/browser/use-window-key';
import { useArcadeRun } from '@/libraries/hooks/game/use-arcade-run';
import { useCanvasDrawing } from '@/libraries/hooks/game/use-canvas-drawing';
import { useGameLoop } from '@/libraries/hooks/game/use-game-loop';
import { useRunRandom } from '@/libraries/hooks/game/use-run-random';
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
} from './color-gates.logic';

const CANVAS_SCALE = 2;
const JUMP_KEYS = [' ', 'ArrowUp', 'w', 'W'];
const FULL_TURN = Math.PI * 2;
const SECTION_ANGLE = FULL_TURN / COLOR_COUNT;
const BALL_OUTLINE_WIDTH = 2;
/** From one bead of a ring to the next, in beads. */
const BEAD_SPACING = 0.95;
/** How far a sign reaches from its middle, of the width it stands on. */
const SIGN_SHARE = 0.28;
const SIGN_LINE_WIDTH = 2.2;

const COLORS = {
  flame: ['--flame-500', '#ff7a45'],
  grape: ['--grape-300', '#c1b1fc'],
  ink: ['--on-bright', '#120e2b'],
  mint: ['--mint-500', '#21c08b'],
  outline: ['--ink-900', '#14112e'],
  sky: ['--color-surface-sunken', '#181536'],
  sun: ['--sun-500', '#ffc21a'],
} as const;

/** What the obstacles are drawn with. The colours are in the order the game numbers them. */
interface Paint {
  colors: string[];
  /** For the sign on each colour. */
  ink: string;
}

type Palette = Record<keyof typeof COLORS, string>;

const paintOf = (palette: Palette): Paint => ({
  colors: [palette.grape, palette.mint, palette.sun, palette.flame],
  ink: palette.ink,
});

function ColorGates({ difficulty, onFinish, seed }: LevelGameProps) {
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
    storageKey: `color-gates:${difficulty}`,
  });

  const { phase } = run;

  const draw = () => {
    const scene = canvas.prepare();
    if (!scene) return;
    const { colors, context } = scene;
    const current = play.current;
    const paint = paintOf(colors);
    context.fillStyle = colors.sky;
    context.fillRect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);

    for (const obstacle of current.obstacles) {
      drawObstacle(context, obstacle, obstacle.y - current.cameraTop, paint);
      if (!obstacle.switcherTaken)
        drawSwitcher(context, obstacle.switcherY - current.cameraTop, paint);
    }

    const ballCenterY = current.ballY - current.cameraTop;
    context.fillStyle = paint.colors[current.color] as string;
    context.strokeStyle = colors.outline;
    context.lineWidth = BALL_OUTLINE_WIDTH;
    context.beginPath();
    context.moveTo(CENTER_X, ballCenterY - BALL_RADIUS - 2);
    context.lineTo(CENTER_X + BALL_RADIUS + 1, ballCenterY);
    context.lineTo(CENTER_X, ballCenterY + BALL_RADIUS + 2);
    context.lineTo(CENTER_X - BALL_RADIUS - 1, ballCenterY);
    context.closePath();
    context.fill();
    context.stroke();
    drawSign(context, paint, current.color, CENTER_X, ballCenterY, BALL_RADIUS * 2);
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
        t('play.colorGates.summary', { best, score: result.play.score })
      );
    }
  }, phase === 'running');

  const status =
    phase === 'over'
      ? {
          text: t(crashed ? 'play.colorGates.crashed' : 'play.colorGates.fell', { score }),
          tone: score >= rules.goal ? ('you' as const) : ('cpu' as const),
        }
      : {
          text:
            phase === 'ready'
              ? t('play.colorGates.ready', { goal: rules.goal })
              : t('play.colorGates.running'),
          tone: 'neutral' as const,
        };

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{ label: t('play.colorGates.best'), neutral: true, score: run.best }}
        you={{ label: t('play.colorGates.score'), score }}
      />

      <ArcadeCanvas
        canvasRef={canvas.canvasRef}
        controls={
          phase === 'running' ? (
            <Button icon="up" onClick={jumpNow} size="sm" variant="primary">
              {t('play.colorGates.jump')}
            </Button>
          ) : undefined
        }
        fieldHeight={FIELD_HEIGHT}
        fieldWidth={FIELD_WIDTH}
        label={t('play.colorGates.fieldLabel')}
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
  paint: Paint
) {
  const segmentWidth = FIELD_WIDTH / COLOR_COUNT;

  // Draw one extra segment on each side, so that the sliding bars always cover the whole width.
  for (let segment = -COLOR_COUNT; segment < COLOR_COUNT * 2; segment++) {
    const left = segment * segmentWidth + offset;
    const wrapped = ((left % FIELD_WIDTH) + FIELD_WIDTH) % FIELD_WIDTH;
    const index = ((segment % COLOR_COUNT) + COLOR_COUNT) % COLOR_COUNT;
    context.fillStyle = paint.colors[index] as string;
    context.fillRect(wrapped, centerY - BARS.thickness / 2, segmentWidth, BARS.thickness);
    context.fillRect(
      wrapped - FIELD_WIDTH,
      centerY - BARS.thickness / 2,
      segmentWidth,
      BARS.thickness
    );

    for (const part of [0.2, 0.5, 0.8]) {
      const markX = wrapped + segmentWidth * part;
      drawSign(context, paint, index, markX, centerY, BARS.thickness);
      drawSign(context, paint, index, markX - FIELD_WIDTH, centerY, BARS.thickness);
    }
  }
}

function drawCross(
  context: CanvasRenderingContext2D,
  centerY: number,
  turned: number,
  paint: Paint
) {
  paint.colors.forEach((color, arm) => {
    context.save();
    context.translate(CENTER_X, centerY);
    context.rotate(turned + arm * SECTION_ANGLE);
    context.fillStyle = color;
    context.fillRect(0, -CROSS.thickness / 2, CROSS.length, CROSS.thickness);
    for (const part of [0.4, 0.8])
      drawSign(context, paint, arm, CROSS.length * part, 0, CROSS.thickness);
    context.restore();
  });
}

function drawObstacle(
  context: CanvasRenderingContext2D,
  obstacle: Obstacle,
  centerY: number,
  paint: Paint
) {
  switch (obstacle.kind) {
    case 'bars':
      drawBars(context, centerY, obstacle.angle, paint);
      break;
    case 'cross':
      drawCross(context, centerY, obstacle.angle, paint);
      break;
    case 'double-ring':
      drawRingSections(
        context,
        centerY,
        obstacle.angle,
        DOUBLE_RING.outer.radius,
        DOUBLE_RING.outer.thickness,
        paint
      );
      drawRingSections(
        context,
        centerY,
        -obstacle.angle,
        DOUBLE_RING.inner.radius,
        DOUBLE_RING.inner.thickness,
        paint
      );
      break;
    case 'ring':
      drawRingSections(context, centerY, obstacle.angle, RING.radius, RING.thickness, paint);
      break;
  }
}

function drawRingSections(
  context: CanvasRenderingContext2D,
  centerY: number,
  turned: number,
  radius: number,
  thickness: number,
  paint: Paint
) {
  const middle = radius - thickness / 2;
  const beadsPerSection = Math.round((middle * SECTION_ANGLE) / (thickness * BEAD_SPACING));

  paint.colors.forEach((color, section) => {
    for (let bead = 0; bead < beadsPerSection; bead++) {
      const angle = turned + (section + (bead + 0.5) / beadsPerSection) * SECTION_ANGLE;
      const beadX = CENTER_X + Math.cos(angle) * middle;
      const beadY = centerY + Math.sin(angle) * middle;
      context.fillStyle = color;
      context.beginPath();
      context.arc(beadX, beadY, thickness / 2, 0, FULL_TURN);
      context.fill();
      drawSign(context, paint, section, beadX, beadY, thickness);
    }
  });
}

/** Each colour also has a sign: none, a bar, a triangle or a cross. So nobody has to tell colours apart. */
function drawSign(
  context: CanvasRenderingContext2D,
  paint: Paint,
  index: number,
  centerX: number,
  centerY: number,
  space: number
) {
  const reach = space * SIGN_SHARE;
  context.save();
  context.fillStyle = paint.ink;
  context.strokeStyle = paint.ink;
  context.lineWidth = SIGN_LINE_WIDTH;
  context.beginPath();

  switch (index) {
    // The first colour is the plain one.
    case 0:
      break;
    case 1:
      context.fillRect(centerX - reach, centerY - reach * 0.4, reach * 2, reach * 0.8);
      break;
    case 2:
      context.moveTo(centerX, centerY - reach);
      context.lineTo(centerX + reach, centerY + reach * 0.8);
      context.lineTo(centerX - reach, centerY + reach * 0.8);
      context.closePath();
      context.fill();
      break;
    default:
      context.moveTo(centerX - reach * 0.8, centerY - reach * 0.8);
      context.lineTo(centerX + reach * 0.8, centerY + reach * 0.8);
      context.moveTo(centerX + reach * 0.8, centerY - reach * 0.8);
      context.lineTo(centerX - reach * 0.8, centerY + reach * 0.8);
      context.stroke();
  }

  context.restore();
}

function drawSwitcher(context: CanvasRenderingContext2D, centerY: number, paint: Paint) {
  paint.colors.forEach((color, section) => {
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

ColorGates.displayName = 'ColorGates';

export default ColorGates;
