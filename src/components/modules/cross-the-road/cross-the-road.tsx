'use client';

import { type PointerEvent, useEffect, useRef, useState } from 'react';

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
} from './cross-the-road.logic';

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
  beak: ['--flame-500', '#ff7a45'],
  car: ['--rose-500', '#ff5c9a'],
  chick: ['--sun-500', '#ffc21a'],
  grass: ['--mint-600', '#12946a'],
  log: ['--flame-600', '#c95a26'],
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
  frogRow: number;
  frogX: number;
}

const viewOf = (play: Play): View => ({
  cameraRow: play.cameraRow,
  frogRow: play.frogRow,
  frogX: play.frogX,
});

function CrossTheRoad({ difficulty, onFinish }: GameProps) {
  const { t } = useT();
  const rules = RULES[difficulty];
  const reducedMotion = useReducedMotion();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const palette = useRef<null | Palette>(null);
  const [firstPlay] = useState(() => newPlay(rules));
  const play = useRef<Play>(firstPlay);
  const view = useRef<View>(viewOf(firstPlay));
  const swipeStart = useRef<null | { x: number; y: number }>(null);
  const [score, setScore] = useState(0);
  const [cause, setCause] = useState<Hazard | null>(null);
  const run = useArcadeRun({
    goal: rules.goal,
    onFinish,
    storageKey: `cross-the-road:${difficulty}`,
  });
  const { phase } = run;

  const draw = () => {
    const context = prepareContext(canvasRef.current, CANVAS_SCALE);
    palette.current ??= readCssColors(COLORS);
    if (!context) return;
    const colors = palette.current;
    const shown = view.current;
    for (const lane of play.current.lanes) {
      const top = FIELD_HEIGHT - (lane.row - shown.cameraRow + 1) * CELL_SIZE;
      if (top < FIELD_HEIGHT && top + CELL_SIZE > 0) drawLane(context, lane, top, colors);
    }
    drawChick(
      context,
      shown.frogX * CELL_SIZE,
      FIELD_HEIGHT - (shown.frogRow - shown.cameraRow + 1) * CELL_SIZE,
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
    run.finish(reached, (best) => t('play.crossTheRoad.summary', { best, score: reached }));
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
    const result = advance(play.current, seconds, rules);
    play.current = result.play;
    const target = viewOf(result.play);
    const follow = reducedMotion ? 1 : 1 - Math.exp(-EASE_RATE * seconds);
    view.current = {
      cameraRow: view.current.cameraRow + (target.cameraRow - view.current.cameraRow) * follow,
      frogRow: view.current.frogRow + (target.frogRow - view.current.frogRow) * follow,
      frogX: view.current.frogX + (target.frogX - view.current.frogX) * follow,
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
    carried: t('play.crossTheRoad.carried', { score }),
    crashed: t('play.crossTheRoad.crashed', { score }),
    drowned: t('play.crossTheRoad.drowned', { score }),
  };
  const status =
    phase === 'over'
      ? {
          text: cause ? causeTexts[cause] : t('play.crossTheRoad.crossed', { score }),
          tone: cause ? ('cpu' as const) : ('you' as const),
        }
      : {
          text:
            phase === 'ready'
              ? t('play.crossTheRoad.ready', { goal: rules.goal })
              : t('play.crossTheRoad.running'),
          tone: 'neutral' as const,
        };

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{ label: t('play.crossTheRoad.best'), neutral: true, score: run.best }}
        you={{ label: t('play.crossTheRoad.score'), score }}
      />
      <ArcadeCanvas
        canvasRef={canvasRef}
        controls={
          phase === 'running' ? (
            <>
              <Button icon="back" onClick={() => hopTowards('left')} size="sm" variant="secondary">
                {t('play.crossTheRoad.left')}
              </Button>
              <Button icon="up" onClick={() => hopTowards('up')} size="sm" variant="primary">
                {t('play.crossTheRoad.forward')}
              </Button>
              <Button icon="down" onClick={() => hopTowards('down')} size="sm" variant="secondary">
                {t('play.crossTheRoad.back')}
              </Button>
              <Button icon="next" onClick={() => hopTowards('right')} size="sm" variant="secondary">
                {t('play.crossTheRoad.right')}
              </Button>
            </>
          ) : undefined
        }
        fieldHeight={FIELD_HEIGHT}
        fieldWidth={FIELD_WIDTH}
        label={t('play.crossTheRoad.fieldLabel')}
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

function drawChick(context: CanvasRenderingContext2D, left: number, top: number, colors: Palette) {
  const size = CELL_SIZE - 10;
  context.fillStyle = colors.chick;
  context.strokeStyle = colors.outline;
  context.lineWidth = 2;
  context.beginPath();
  context.roundRect(left + 5, top + 5, size, size, 9);
  context.fill();
  context.stroke();
  context.fillStyle = colors.outline;
  context.fillRect(left + 12, top + 12, 4, 4);
  context.fillRect(left + CELL_SIZE - 16, top + 12, 4, 4);
  context.fillStyle = colors.beak;
  context.fillRect(left + CELL_SIZE / 2 - 4, top + 20, 8, 6);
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

CrossTheRoad.displayName = 'CrossTheRoad';

export default CrossTheRoad;
