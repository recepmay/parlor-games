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
import { pointerToField, prepareContext, readCssColors } from '@/libraries/utilities/canvas';
import layout from '@/styles/layout.module.scss';

import {
  advance,
  CELL,
  type Direction,
  FIELD_HEIGHT,
  FIELD_WIDTH,
  fire,
  INVADER,
  moveShipTo,
  newWave,
  type Play,
  RULES,
  SHIP,
  STARTING_LIVES,
} from './space-invaders.logic';

const CANVAS_SCALE = 3;
const FIRE_KEYS = [' ', 'ArrowUp', 'w', 'W'];
const DIRECTION_BY_KEY: Record<string, Direction> = {
  a: -1,
  A: -1,
  ArrowLeft: -1,
  ArrowRight: 1,
  d: 1,
  D: 1,
};
const BLINKS_PER_SECOND = 8;

const COLORS = {
  enemyShot: ['--red-500', '#e5384f'],
  invaderOne: ['--rose-500', '#ff5c9a'],
  invaderThree: ['--mint-500', '#21c08b'],
  invaderTwo: ['--grape-500', '#8b5cf6'],
  ship: ['--color-you', '#3556ff'],
  shot: ['--color-text', '#ffffff'],
  sky: ['--color-surface-sunken', '#181536'],
} as const;

function SpaceInvaders({ difficulty, onFinish }: GameProps) {
  const { t } = useT();
  const rules = RULES[difficulty];
  const reducedMotion = useReducedMotion();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const palette = useRef<null | ReturnType<typeof readCssColors<typeof COLORS>>>(null);
  const [firstPlay] = useState(() => newWave(rules, 1));
  const play = useRef<Play>(firstPlay);
  const direction = useRef<Direction>(0);
  const clock = useRef(0);
  const [ending, setEnding] = useState<'lost' | 'won' | null>(null);
  const [hud, setHud] = useState({ lives: STARTING_LIVES, score: 0, wave: 1 });
  const run = useArcadeRun({
    goal: 0,
    onFinish,
    storageKey: `space-invaders:${difficulty}`,
  });
  const { phase } = run;

  const draw = () => {
    const context = prepareContext(canvasRef.current, CANVAS_SCALE);
    palette.current ??= readCssColors(COLORS);
    const colors = palette.current;
    if (!context) return;
    const current = play.current;
    context.fillStyle = colors.sky;
    context.fillRect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);

    const rowColors = [
      colors.invaderOne,
      colors.invaderTwo,
      colors.invaderTwo,
      colors.invaderThree,
      colors.invaderThree,
    ];
    const marching = !reducedMotion && Math.floor(clock.current * 2) % 2 === 0;
    current.alive.forEach((isAlive, index) => {
      if (!isAlive) return;
      const row = Math.floor(index / rules.columns);
      const column = index % rules.columns;
      const left = current.offsetX + column * CELL.width;
      const top = current.offsetY + row * CELL.height;
      context.fillStyle = rowColors[row] as string;
      context.fillRect(left + 4, top, INVADER.width - 8, INVADER.height - 6);
      context.fillRect(left, top + 5, INVADER.width, 6);
      const legInset = marching ? 4 : 8;
      context.fillRect(left + legInset, top + INVADER.height - 6, 4, 6);
      context.fillRect(left + INVADER.width - legInset - 4, top + INVADER.height - 6, 4, 6);
      context.fillStyle = colors.sky;
      context.fillRect(left + 7, top + 4, 3, 3);
      context.fillRect(left + INVADER.width - 10, top + 4, 3, 3);
    });

    context.fillStyle = colors.shot;
    if (current.bullet) context.fillRect(current.bullet.x - 1.5, current.bullet.y, 3, 10);
    context.fillStyle = colors.enemyShot;
    for (const bullet of current.enemyBullets) context.fillRect(bullet.x - 2, bullet.y, 4, 10);

    // The ship blinks while it is protected. Reduced motion shows it dimmed instead.
    const protectedNow = current.invulnerable > 0;
    const visible =
      reducedMotion || !protectedNow || Math.floor(clock.current * BLINKS_PER_SECOND) % 2 === 0;
    if (visible) {
      context.globalAlpha = reducedMotion && protectedNow ? 0.5 : 1;
      context.fillStyle = colors.ship;
      context.fillRect(current.shipX - SHIP.width / 2, SHIP.y + 6, SHIP.width, SHIP.height - 6);
      context.fillRect(current.shipX - 5, SHIP.y, 10, 8);
      context.globalAlpha = 1;
    }
  };

  useEffect(() => {
    draw();
  });

  const shoot = () => {
    if (phase === 'running') play.current = fire(play.current);
  };

  useWindowKey(
    'keydown',
    (event) => {
      const sideways = DIRECTION_BY_KEY[event.key];
      if (sideways !== undefined) {
        event.preventDefault();
        direction.current = sideways;
      } else if (FIRE_KEYS.includes(event.key)) {
        event.preventDefault();
        shoot();
      }
    },
    { enabled: phase === 'running' }
  );
  useWindowKey(
    'keyup',
    (event) => {
      const sideways = DIRECTION_BY_KEY[event.key];
      if (sideways !== undefined && sideways === direction.current) direction.current = 0;
    },
    { enabled: phase === 'running' }
  );

  const steerWithPointer = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (phase !== 'running') return;
    const { x } = pointerToField(event, event.currentTarget, FIELD_WIDTH, FIELD_HEIGHT);
    play.current = moveShipTo(play.current, x);
  };

  useGameLoop((deltaMs) => {
    const seconds = deltaMs / 1000;
    clock.current += seconds;
    const result = advance(play.current, seconds, rules, direction.current);
    play.current = result.play;
    const { lives, score, wave } = result.play;
    if (lives !== hud.lives || score !== hud.score || wave !== hud.wave)
      setHud({ lives, score, wave });
    draw();
    if (result.play.status !== 'playing') {
      const won = result.play.status === 'won';
      setEnding(won ? 'won' : 'lost');
      run.finish(
        score,
        (best) =>
          t(won ? 'play.spaceInvaders.summaryWon' : 'play.spaceInvaders.summaryLost', {
            best,
            score,
            wave,
          }),
        won ? 'win' : 'lose'
      );
    }
  }, phase === 'running');

  const setDirection = (value: Direction) => {
    direction.current = value;
  };
  const status =
    phase === 'over'
      ? ending === 'won'
        ? { text: t('play.spaceInvaders.won', { score: hud.score }), tone: 'you' as const }
        : { text: t('play.spaceInvaders.lost', { score: hud.score }), tone: 'cpu' as const }
      : {
          text:
            phase === 'ready'
              ? t('play.spaceInvaders.ready', { waves: rules.waves })
              : t('play.spaceInvaders.playing'),
          tone: 'neutral' as const,
        };

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{ label: t('play.spaceInvaders.lives'), neutral: true, score: hud.lives }}
        middle={t('play.spaceInvaders.wave', { count: hud.wave, total: rules.waves })}
        you={{ label: t('play.spaceInvaders.score'), score: hud.score }}
      />
      <ArcadeCanvas
        canvasRef={canvasRef}
        controls={
          phase === 'running' ? (
            <>
              <Button
                icon="back"
                onPointerCancel={() => setDirection(0)}
                onPointerDown={() => setDirection(-1)}
                onPointerLeave={() => setDirection(0)}
                onPointerUp={() => setDirection(0)}
                size="sm"
                variant="secondary"
              >
                {t('play.spaceInvaders.left')}
              </Button>
              <Button icon="up" onClick={shoot} size="sm" variant="primary">
                {t('play.spaceInvaders.fire')}
              </Button>
              <Button
                icon="next"
                iconAfter
                onPointerCancel={() => setDirection(0)}
                onPointerDown={() => setDirection(1)}
                onPointerLeave={() => setDirection(0)}
                onPointerUp={() => setDirection(0)}
                size="sm"
                variant="secondary"
              >
                {t('play.spaceInvaders.right')}
              </Button>
            </>
          ) : undefined
        }
        fieldHeight={FIELD_HEIGHT}
        fieldWidth={FIELD_WIDTH}
        label={t('play.spaceInvaders.fieldLabel')}
        onPause={run.pause}
        onPointerDown={(event) => {
          steerWithPointer(event);
          shoot();
        }}
        onPointerMove={(event) => {
          if (event.pointerType === 'mouse' || event.buttons > 0) steerWithPointer(event);
        }}
        onResume={run.resume}
        onStart={run.start}
        phase={phase}
        scale={CANVAS_SCALE}
      />
      <StatusLine tone={status.tone}>{status.text}</StatusLine>
    </div>
  );
}

SpaceInvaders.displayName = 'SpaceInvaders';

export default SpaceInvaders;
