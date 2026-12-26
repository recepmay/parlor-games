'use client';

import { useEffect, useRef, useState } from 'react';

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
  type Cat,
  type CatKind,
  type Direction,
  HEIGHT,
  newLevel,
  type Play,
  positionOf,
  RULES,
  STARTING_LIVES,
  turn,
  WIDTH,
} from './crumb-chase.logic';

const TILE = 20;
const FIELD_WIDTH = WIDTH * TILE;
const FIELD_HEIGHT = HEIGHT * TILE;
const CANVAS_SCALE = 2;
const SWIPE_DISTANCE = 18;
const FRIGHTENED_WARNING_SECONDS = 2;

const KEY_DIRECTIONS: Record<string, Direction> = {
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

const FACING: Record<Direction, number> = {
  down: Math.PI / 2,
  left: Math.PI,
  right: 0,
  up: -Math.PI / 2,
};

const COLORS = {
  ambusher: ['--grape-500', '#8b5cf6'],
  bell: ['--sun-500', '#ffc21a'],
  chaser: ['--flame-500', '#ff7a45'],
  crumb: ['--sand-200', '#eaddc1'],
  ear: ['--rose-300', '#efb4ca'],
  face: ['--on-bright', '#14112e'],
  frightened: ['--ink-400', '#8a8ba4'],
  frightenedWarning: ['--ink-800', '#cfd0dc'],
  ground: ['--color-surface-sunken', '#181536'],
  hedge: ['--mint-600', '#12946a'],
  mouse: ['--ink-900', '#e5e5ed'],
  shy: ['--cobalt-300', '#8db4ff'],
  wanderer: ['--rose-500', '#ff5c9a'],
} as const;

type Palette = Record<keyof typeof COLORS, string>;

function CrumbChase({ difficulty, onFinish, seed }: LevelGameProps) {
  const { t } = useT();
  const random = useRunRandom(seed);
  const rules = RULES[difficulty];
  const reducedMotion = useReducedMotion();
  const canvas = useCanvasDrawing(COLORS, CANVAS_SCALE);
  const [firstPlay] = useState(() => newLevel(rules, 1));
  const play = useRef<Play>(firstPlay);
  const clock = useRef(0);
  const swipeStart = useRef<null | { x: number; y: number }>(null);
  const [ending, setEnding] = useState<'lost' | 'won' | null>(null);
  const [hud, setHud] = useState({ level: 1, lives: STARTING_LIVES, score: 0 });
  const run = useArcadeRun({ goal: 0, onFinish, storageKey: `crumb-chase:${difficulty}` });
  const { phase } = run;

  const drawCat = (
    context: CanvasRenderingContext2D,
    cat: Cat,
    colors: Palette,
    frightenedFor: number
  ) => {
    const { x, y } = positionOf(cat);
    const blinkOn = !reducedMotion && Math.floor(clock.current * 6) % 2 === 0;
    const warning = frightenedFor < FRIGHTENED_WARNING_SECONDS && (reducedMotion || blinkOn);

    const fur =
      cat.mode !== 'frightened'
        ? colors[cat.kind satisfies CatKind]
        : warning
          ? colors.frightenedWarning
          : colors.frightened;

    context.save();
    context.translate((x + 0.5) * TILE, (y + 0.5) * TILE);
    // A cat on its way home is only a shadow.
    context.globalAlpha = cat.mode === 'eaten' ? 0.35 : 1;
    context.fillStyle = fur;

    for (const side of [-1, 1]) {
      context.beginPath();
      context.moveTo(side * 8, -9);
      context.lineTo(side * 8, -1);
      context.lineTo(side * 1, -5);
      context.closePath();
      context.fill();
    }

    context.beginPath();
    context.ellipse(0, 1, 8.5, 7, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = colors.face;

    for (const side of [-1, 1]) {
      context.beginPath();
      context.ellipse(side * 3.5, 0, 1.1, 2.2, 0, 0, Math.PI * 2);
      context.fill();
    }

    context.fillRect(-1, 3.5, 2, 1.5);
    context.restore();
  };

  const drawMouse = (context: CanvasRenderingContext2D, mouse: Play['mouse'], colors: Palette) => {
    const { x, y } = positionOf(mouse);
    const wag = reducedMotion ? 0 : Math.sin(clock.current * 12) * 2.5;
    context.save();
    context.translate((x + 0.5) * TILE, (y + 0.5) * TILE);
    context.rotate(FACING[mouse.direction ?? mouse.want ?? 'left']);
    context.strokeStyle = colors.ear;
    context.lineWidth = 1.8;
    context.beginPath();
    context.moveTo(-5, 0);
    context.quadraticCurveTo(-8, wag, -11, -wag);
    context.stroke();
    context.fillStyle = colors.mouse;
    context.beginPath();
    context.ellipse(-1, 0, 7, 5.2, 0, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.moveTo(3, -4.4);
    context.lineTo(10, 0);
    context.lineTo(3, 4.4);
    context.closePath();
    context.fill();
    context.fillStyle = colors.ear;

    for (const side of [-1, 1]) {
      context.beginPath();
      context.arc(1, side * 5, 3, 0, Math.PI * 2);
      context.fill();
    }

    context.beginPath();
    context.arc(9.5, 0, 1.3, 0, Math.PI * 2);
    context.fill();
    context.restore();
  };

  const draw = () => {
    const scene = canvas.prepare();
    if (!scene) return;
    const { colors, context } = scene;
    const current = play.current;
    context.fillStyle = colors.ground;
    context.fillRect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);

    current.cells.forEach((cell, index) => {
      const left = (index % WIDTH) * TILE;
      const top = Math.floor(index / WIDTH) * TILE;

      if (cell === 'wall') {
        context.fillStyle = colors.hedge;
        context.fillRect(left, top, TILE, TILE);
      } else if (cell === 'dot') {
        context.fillStyle = colors.crumb;
        context.beginPath();
        context.moveTo(left + TILE / 2 - 2.5, top + TILE / 2 + 2);
        context.lineTo(left + TILE / 2, top + TILE / 2 - 2.5);
        context.lineTo(left + TILE / 2 + 2.5, top + TILE / 2 + 1.5);
        context.closePath();
        context.fill();
      } else if (cell === 'bell') {
        const swing = reducedMotion ? 0 : Math.sin(clock.current * 6) * 0.25;
        drawBell(context, left + TILE / 2, top + TILE / 2, swing, colors);
      }
    });

    for (const cat of current.cats) drawCat(context, cat, colors, current.frightenedFor);
    drawMouse(context, current.mouse, colors);
  };

  useEffect(() => {
    draw();
  });

  const steer = (direction: Direction) => {
    if (phase === 'running') play.current = turn(play.current, direction);
  };

  useWindowKey(
    'keydown',
    (event) => {
      const direction = KEY_DIRECTIONS[event.key];
      if (!direction) return;
      event.preventDefault();
      steer(direction);
    },
    { enabled: phase === 'running' }
  );

  const swipe = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const start = swipeStart.current;
    if (!start) return;
    const deltaX = event.clientX - start.x;
    const deltaY = event.clientY - start.y;
    if (Math.max(Math.abs(deltaX), Math.abs(deltaY)) < SWIPE_DISTANCE) return;
    steer(
      Math.abs(deltaX) > Math.abs(deltaY)
        ? deltaX > 0
          ? 'right'
          : 'left'
        : deltaY > 0
          ? 'down'
          : 'up'
    );
    swipeStart.current = { x: event.clientX, y: event.clientY };
  };

  useGameLoop((deltaMs) => {
    const seconds = deltaMs / 1000;
    clock.current += seconds;
    const result = advance(play.current, seconds, rules, random);
    play.current = result.play;
    const { level, lives, score } = result.play;
    if (lives !== hud.lives || score !== hud.score || level !== hud.level)
      setHud({ level, lives, score });
    draw();

    if (result.play.status !== 'playing') {
      const won = result.play.status === 'won';
      setEnding(won ? 'won' : 'lost');
      run.finish(
        score,
        (best) =>
          t(won ? 'play.crumbChase.summaryWon' : 'play.crumbChase.summaryLost', {
            best,
            level,
            score,
          }),
        won ? 'win' : 'lose'
      );
    }
  }, phase === 'running');

  const status =
    phase === 'over'
      ? ending === 'won'
        ? { text: t('play.crumbChase.won', { score: hud.score }), tone: 'you' as const }
        : { text: t('play.crumbChase.lost', { score: hud.score }), tone: 'cpu' as const }
      : {
          text:
            phase === 'ready'
              ? t('play.crumbChase.ready', { levels: rules.levels })
              : t('play.crumbChase.playing'),
          tone: 'neutral' as const,
        };

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{ label: t('play.crumbChase.lives'), neutral: true, score: hud.lives }}
        middle={t('play.crumbChase.level', { count: hud.level, total: rules.levels })}
        you={{ label: t('play.crumbChase.score'), score: hud.score }}
      />

      <ArcadeCanvas
        canvasRef={canvas.canvasRef}
        controls={phase === 'running' ? <ArrowButtons onPress={steer} /> : undefined}
        fieldHeight={FIELD_HEIGHT}
        fieldWidth={FIELD_WIDTH}
        label={t('play.crumbChase.fieldLabel')}
        onPause={run.pause}
        onPointerCancel={() => (swipeStart.current = null)}
        onPointerDown={(event) => (swipeStart.current = { x: event.clientX, y: event.clientY })}
        onPointerMove={swipe}
        onPointerUp={() => (swipeStart.current = null)}
        onResume={run.resume}
        onStart={run.start}
        phase={phase}
        scale={CANVAS_SCALE}
      />

      <StatusLine tone={status.tone}>{status.text}</StatusLine>
    </div>
  );
}

function drawBell(
  context: CanvasRenderingContext2D,
  centerX: number,
  centerY: number,
  swing: number,
  colors: Palette
) {
  context.save();
  context.translate(centerX, centerY);
  context.rotate(swing);
  context.fillStyle = colors.bell;
  context.beginPath();
  context.arc(0, -1, 5, Math.PI, 0);
  context.lineTo(6.5, 4.5);
  context.lineTo(-6.5, 4.5);
  context.closePath();
  context.fill();
  context.beginPath();
  context.arc(0, 6, 1.8, 0, Math.PI * 2);
  context.fill();
  context.restore();
}

CrumbChase.displayName = 'CrumbChase';

export default CrumbChase;
