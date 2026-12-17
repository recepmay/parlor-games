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
  type Direction,
  type Ghost,
  type GhostKind,
  HEIGHT,
  newLevel,
  type Play,
  positionOf,
  RULES,
  STARTING_LIVES,
  turn,
  WIDTH,
} from './pac-man.logic';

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
const MOUTH_ANGLE: Record<Direction, number> = {
  down: Math.PI / 2,
  left: Math.PI,
  right: 0,
  up: -Math.PI / 2,
};

const COLORS = {
  ambusher: ['--rose-500', '#ff5c9a'],
  chaser: ['--red-500', '#e5384f'],
  dot: ['--sun-300', '#ffd96b'],
  frightened: ['--cobalt-500', '#3556ff'],
  frightenedWarning: ['--color-text', '#ffffff'],
  pacman: ['--sun-500', '#ffc21a'],
  shy: ['--flame-500', '#ff7a45'],
  sky: ['--color-surface-sunken', '#181536'],
  wall: ['--cobalt-300', '#8db4ff'],
  wanderer: ['--mint-500', '#21c08b'],
} as const;

type Palette = Record<keyof typeof COLORS, string>;

function PacMan({ difficulty, onFinish }: GameProps) {
  const { t } = useT();
  const rules = RULES[difficulty];
  const reducedMotion = useReducedMotion();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const palette = useRef<null | Palette>(null);
  const [firstPlay] = useState(() => newLevel(rules, 1));
  const play = useRef<Play>(firstPlay);
  const clock = useRef(0);
  const swipeStart = useRef<null | { x: number; y: number }>(null);
  const [ending, setEnding] = useState<'lost' | 'won' | null>(null);
  const [hud, setHud] = useState({ level: 1, lives: STARTING_LIVES, score: 0 });
  const run = useArcadeRun({ goal: 0, onFinish, storageKey: `pac-man:${difficulty}` });
  const { phase } = run;

  const drawGhost = (
    context: CanvasRenderingContext2D,
    ghost: Ghost,
    colors: Palette,
    frightenedFor: number
  ) => {
    const { x, y } = positionOf(ghost);
    const centerX = (x + 0.5) * TILE;
    const centerY = (y + 0.5) * TILE;
    const radius = TILE * 0.42;
    const blinkOn = !reducedMotion && Math.floor(clock.current * 6) % 2 === 0;
    const warning = frightenedFor < FRIGHTENED_WARNING_SECONDS && (reducedMotion || blinkOn);
    if (ghost.mode !== 'eaten') {
      context.fillStyle =
        ghost.mode === 'frightened'
          ? warning
            ? colors.frightenedWarning
            : colors.frightened
          : colors[ghost.kind satisfies GhostKind];
      context.beginPath();
      context.arc(centerX, centerY - 1, radius, Math.PI, 0);
      context.lineTo(centerX + radius, centerY + radius);
      context.lineTo(centerX - radius, centerY + radius);
      context.closePath();
      context.fill();
    }
    context.fillStyle = '#ffffff';
    for (const offset of [-3.5, 3.5]) {
      context.beginPath();
      context.arc(centerX + offset, centerY - 3, 2.6, 0, Math.PI * 2);
      context.fill();
    }
    if (ghost.mode !== 'eaten') {
      context.fillStyle = ghost.mode === 'frightened' ? colors.sky : '#14112e';
      for (const offset of [-3.5, 3.5]) context.fillRect(centerX + offset - 1, centerY - 3, 2, 2);
    }
  };

  const draw = () => {
    const context = prepareContext(canvasRef.current, CANVAS_SCALE);
    palette.current ??= readCssColors(COLORS);
    const colors = palette.current;
    if (!context) return;
    const current = play.current;
    context.fillStyle = colors.sky;
    context.fillRect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);

    current.cells.forEach((cell, index) => {
      const left = (index % WIDTH) * TILE;
      const top = Math.floor(index / WIDTH) * TILE;
      if (cell === 'wall') {
        context.fillStyle = colors.wall;
        context.beginPath();
        context.roundRect(left + 2, top + 2, TILE - 4, TILE - 4, 4);
        context.fill();
      } else if (cell === 'dot') {
        context.fillStyle = colors.dot;
        context.fillRect(left + TILE / 2 - 1.5, top + TILE / 2 - 1.5, 3, 3);
      } else if (cell === 'pellet') {
        const pulse = reducedMotion ? 1 : 0.8 + Math.sin(clock.current * 6) * 0.2;
        context.fillStyle = colors.dot;
        context.beginPath();
        context.arc(left + TILE / 2, top + TILE / 2, 5.5 * pulse, 0, Math.PI * 2);
        context.fill();
      }
    });

    for (const ghost of current.ghosts) drawGhost(context, ghost, colors, current.frightenedFor);

    const { pacman } = current;
    const position = positionOf(pacman);
    const mouthOpen = reducedMotion ? 0.35 : 0.1 + Math.abs(Math.sin(clock.current * 12)) * 0.4;
    const facing = MOUTH_ANGLE[pacman.direction ?? pacman.want ?? 'left'];
    const center = { x: (position.x + 0.5) * TILE, y: (position.y + 0.5) * TILE };
    context.fillStyle = colors.pacman;
    context.beginPath();
    context.moveTo(center.x, center.y);
    context.arc(
      center.x,
      center.y,
      TILE * 0.44,
      facing + mouthOpen,
      facing + Math.PI * 2 - mouthOpen
    );
    context.closePath();
    context.fill();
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
    const result = advance(play.current, seconds, rules);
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
          t(won ? 'play.pacMan.summaryWon' : 'play.pacMan.summaryLost', { best, level, score }),
        won ? 'win' : 'lose'
      );
    }
  }, phase === 'running');

  const status =
    phase === 'over'
      ? ending === 'won'
        ? { text: t('play.pacMan.won', { score: hud.score }), tone: 'you' as const }
        : { text: t('play.pacMan.lost', { score: hud.score }), tone: 'cpu' as const }
      : {
          text:
            phase === 'ready'
              ? t('play.pacMan.ready', { levels: rules.levels })
              : t('play.pacMan.playing'),
          tone: 'neutral' as const,
        };

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{ label: t('play.pacMan.lives'), neutral: true, score: hud.lives }}
        middle={t('play.pacMan.level', { count: hud.level, total: rules.levels })}
        you={{ label: t('play.pacMan.score'), score: hud.score }}
      />
      <ArcadeCanvas
        canvasRef={canvasRef}
        controls={
          phase === 'running' ? (
            <>
              <Button icon="back" onClick={() => steer('left')} size="sm" variant="secondary">
                {t('play.pacMan.left')}
              </Button>
              <Button icon="up" onClick={() => steer('up')} size="sm" variant="secondary">
                {t('play.pacMan.up')}
              </Button>
              <Button icon="down" onClick={() => steer('down')} size="sm" variant="secondary">
                {t('play.pacMan.down')}
              </Button>
              <Button
                icon="next"
                iconAfter
                onClick={() => steer('right')}
                size="sm"
                variant="secondary"
              >
                {t('play.pacMan.right')}
              </Button>
            </>
          ) : undefined
        }
        fieldHeight={FIELD_HEIGHT}
        fieldWidth={FIELD_WIDTH}
        label={t('play.pacMan.fieldLabel')}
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

PacMan.displayName = 'PacMan';

export default PacMan;
