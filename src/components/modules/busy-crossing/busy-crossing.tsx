'use client';

import { type PointerEvent, useEffect, useRef, useState } from 'react';

import type { LevelGameProps } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import ArcadeCanvas from '@/components/molecules/arcade-canvas/arcade-canvas';
import ArrowButtons from '@/components/molecules/arrow-buttons/arrow-buttons';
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
  CELL_SIZE,
  FIELD_HEIGHT,
  FIELD_WIDTH,
  type Hazard,
  hop,
  type HopDirection,
  type Lane,
  newPlay,
  type Play,
  RULES,
  scoreOf,
} from './busy-crossing.logic';

const CANVAS_SCALE = 2;
const SWIPE_DISTANCE = 16;

/** How quickly the picture catches up with a hop. Bigger is quicker. */
const EASE_RATE = 22;
const VEHICLE_INSET = 5;
const LANE_MARK_WIDTH = 14;
const LANE_MARK_GAP = 12;

const HOP_KEYS: Record<string, HopDirection> = {
  a: 'left',
  A: 'left',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'up',
  d: 'right',
  D: 'right',
  s: 'down',
  S: 'down',
  w: 'up',
  W: 'up',
};

const COLORS = {
  car: ['--rose-500', '#ff5c9a'],
  face: ['--sand-200', '#eaddc1'],
  grass: ['--mint-600', '#12946a'],
  hedgehog: ['--flame-600', '#c95a26'],
  log: ['--sun-600', '#d5a220'],
  mark: ['--color-border-strong', '#4a4590'],
  outline: ['--ink-900', '#14112e'],
  river: ['--cobalt-600', '#2c55c9'],
  road: ['--color-surface-sunken', '#181536'],
  truck: ['--grape-500', '#8b6bff'],
} as const;

type Palette = Record<keyof typeof COLORS, string>;

/** What the player sees, which eases towards where things really are so that a hop looks like a hop. */
interface View {
  cameraRow: number;
  hedgehogRow: number;
  hedgehogX: number;
}

const viewOf = (play: Play): View => ({
  cameraRow: play.cameraRow,
  hedgehogRow: play.hedgehogRow,
  hedgehogX: play.hedgehogX,
});

function BusyCrossing({ difficulty, onFinish, seed }: LevelGameProps) {
  const { t } = useT();
  const random = useRunRandom(seed);
  const rules = RULES[difficulty];
  const reducedMotion = useReducedMotion();
  const canvas = useCanvasDrawing(COLORS, CANVAS_SCALE);
  const [firstPlay] = useState(() => newPlay(rules, random));
  const play = useRef<Play>(firstPlay);
  const view = useRef<View>(viewOf(firstPlay));
  const swipeStart = useRef<null | { x: number; y: number }>(null);
  const [score, setScore] = useState(0);
  const [cause, setCause] = useState<Hazard | null>(null);

  const run = useArcadeRun({
    goal: rules.goal,
    onFinish,
    storageKey: `busy-crossing:${difficulty}`,
  });

  const { phase } = run;

  const draw = () => {
    const scene = canvas.prepare();
    if (!scene) return;
    const { colors, context } = scene;
    const shown = view.current;

    for (const lane of play.current.lanes) {
      const top = FIELD_HEIGHT - (lane.row - shown.cameraRow + 1) * CELL_SIZE;
      if (top < FIELD_HEIGHT && top + CELL_SIZE > 0) drawLane(context, lane, top, colors);
    }

    drawHedgehog(
      context,
      shown.hedgehogX * CELL_SIZE,
      FIELD_HEIGHT - (shown.hedgehogRow - shown.cameraRow + 1) * CELL_SIZE,
      colors
    );
  };

  useEffect(() => {
    draw();
  });

  const endIfDone = (current: Play, hazard: Hazard | null) => {
    const reached = scoreOf(current);
    setScore(reached);
    if (current.status !== 'lost' && reached < rules.goal) return;
    setCause(hazard);
    run.finish(reached, (best) => t('play.busyCrossing.summary', { best, score: reached }));
  };

  const hopTowards = (direction: HopDirection) => {
    if (phase !== 'running') return;
    const result = hop(play.current, direction);
    play.current = result.play;
    if (reducedMotion) view.current = viewOf(result.play);
    draw();
    endIfDone(result.play, hazardIn(result.events));
  };

  useWindowKey(
    'keydown',
    (event) => {
      const direction = HOP_KEYS[event.key];
      if (!direction || event.repeat) return;
      event.preventDefault();
      hopTowards(direction);
    },
    { enabled: phase === 'running' }
  );

  useGameLoop((deltaMs) => {
    const seconds = deltaMs / 1000;
    const result = advance(play.current, seconds, rules, random);
    play.current = result.play;
    const target = viewOf(result.play);
    const follow = reducedMotion ? 1 : 1 - Math.exp(-EASE_RATE * seconds);
    view.current = {
      cameraRow: view.current.cameraRow + (target.cameraRow - view.current.cameraRow) * follow,
      hedgehogRow:
        view.current.hedgehogRow + (target.hedgehogRow - view.current.hedgehogRow) * follow,
      hedgehogX: view.current.hedgehogX + (target.hedgehogX - view.current.hedgehogX) * follow,
    };
    draw();
    if (result.play.status === 'lost') endIfDone(result.play, hazardIn(result.events));
  }, phase === 'running');

  const swipe = (event: PointerEvent<HTMLCanvasElement>) => {
    const start = swipeStart.current;
    swipeStart.current = null;
    if (!start) return;
    const deltaX = event.clientX - start.x;
    const deltaY = event.clientY - start.y;

    if (Math.max(Math.abs(deltaX), Math.abs(deltaY)) < SWIPE_DISTANCE) {
      hopTowards('up');
    } else if (Math.abs(deltaX) > Math.abs(deltaY)) {
      hopTowards(deltaX > 0 ? 'right' : 'left');
    } else {
      hopTowards(deltaY > 0 ? 'down' : 'up');
    }
  };

  const causeTexts: Record<Hazard, string> = {
    carried: t('play.busyCrossing.carried', { score }),
    crashed: t('play.busyCrossing.crashed', { score }),
    drowned: t('play.busyCrossing.drowned', { score }),
  };

  const status =
    phase === 'over'
      ? {
          text: cause ? causeTexts[cause] : t('play.busyCrossing.crossed', { score }),
          tone: cause ? ('cpu' as const) : ('you' as const),
        }
      : {
          text:
            phase === 'ready'
              ? t('play.busyCrossing.ready', { goal: rules.goal })
              : t('play.busyCrossing.running'),
          tone: 'neutral' as const,
        };

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{ label: t('play.busyCrossing.best'), neutral: true, score: run.best }}
        you={{ label: t('play.busyCrossing.score'), score }}
      />

      <ArcadeCanvas
        canvasRef={canvas.canvasRef}
        controls={
          phase === 'running' ? (
            <ArrowButtons
              labels={{ down: t('play.busyCrossing.back'), up: t('play.busyCrossing.forward') }}
              onPress={hopTowards}
            />
          ) : undefined
        }
        fieldHeight={FIELD_HEIGHT}
        fieldWidth={FIELD_WIDTH}
        label={t('play.busyCrossing.fieldLabel')}
        onPause={run.pause}
        onPointerCancel={() => (swipeStart.current = null)}
        onPointerDown={(event) => (swipeStart.current = { x: event.clientX, y: event.clientY })}
        onPointerUp={swipe}
        onResume={run.resume}
        onStart={run.start}
        phase={phase}
        scale={CANVAS_SCALE}
      />

      <StatusLine tone={status.tone}>{status.text}</StatusLine>
    </div>
  );
}

function drawHedgehog(
  context: CanvasRenderingContext2D,
  left: number,
  top: number,
  colors: Palette
) {
  const centerX = left + CELL_SIZE / 2;
  const centerY = top + CELL_SIZE / 2;
  const radius = CELL_SIZE / 2 - 5;
  const spikes = 14;
  context.fillStyle = colors.hedgehog;
  context.strokeStyle = colors.outline;
  context.lineWidth = 1.5;
  context.beginPath();

  // Every other point of the outline lies further out: the spikes.
  for (let point = 0; point < spikes * 2; point++) {
    const reach = point % 2 === 0 ? radius + 2 : radius - 2;
    const angle = (point / spikes) * Math.PI;
    context.lineTo(centerX + Math.cos(angle) * reach, centerY + Math.sin(angle) * reach);
  }

  context.closePath();
  context.fill();
  context.stroke();
  context.fillStyle = colors.face;
  context.beginPath();
  context.ellipse(centerX, centerY - radius * 0.35, radius * 0.6, radius * 0.5, 0, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = colors.outline;

  for (const [offsetX, offsetY, size] of [
    [-4, -5, 1.6],
    [4, -5, 1.6],
    [0, -10, 2.2],
  ] as const) {
    context.beginPath();
    context.arc(centerX + offsetX, centerY + offsetY, size, 0, Math.PI * 2);
    context.fill();
  }
}

function drawLane(context: CanvasRenderingContext2D, lane: Lane, top: number, colors: Palette) {
  context.fillStyle =
    lane.kind === 'grass' ? colors.grass : lane.kind === 'road' ? colors.road : colors.river;
  context.fillRect(0, top, FIELD_WIDTH, CELL_SIZE);

  if (lane.kind === 'road') {
    context.fillStyle = colors.mark;

    for (let left = 0; left < FIELD_WIDTH; left += LANE_MARK_WIDTH + LANE_MARK_GAP) {
      context.fillRect(left, top + CELL_SIZE - 1, LANE_MARK_WIDTH, 2);
    }
  }

  for (const mover of lane.movers) {
    context.fillStyle =
      lane.kind === 'river' ? colors.log : mover.width > 2 ? colors.truck : colors.car;
    const inset = lane.kind === 'river' ? VEHICLE_INSET - 1 : VEHICLE_INSET;
    context.beginPath();
    context.roundRect(
      mover.x * CELL_SIZE,
      top + inset,
      mover.width * CELL_SIZE,
      CELL_SIZE - inset * 2,
      6
    );
    context.fill();
  }
}

function hazardIn(events: string[]): Hazard | null {
  return (
    (events.find((event) => event === 'crashed' || event === 'drowned' || event === 'carried') as
      Hazard | undefined) ?? null
  );
}

BusyCrossing.displayName = 'BusyCrossing';

export default BusyCrossing;
