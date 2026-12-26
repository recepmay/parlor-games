'use client';

import { useEffect, useRef, useState } from 'react';

import type { LevelGameProps } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import ArcadeCanvas from '@/components/molecules/arcade-canvas/arcade-canvas';
import Button from '@/components/molecules/button/button';
import SteeringButtons from '@/components/molecules/steering-buttons/steering-buttons';
import { useT } from '@/libraries/contexts/i18n-context';
import { useReducedMotion } from '@/libraries/hooks/browser/use-reduced-motion';
import { useWindowKey } from '@/libraries/hooks/browser/use-window-key';
import { useArcadeRun } from '@/libraries/hooks/game/use-arcade-run';
import { useCanvasDrawing } from '@/libraries/hooks/game/use-canvas-drawing';
import { useGameLoop } from '@/libraries/hooks/game/use-game-loop';
import { useRunRandom } from '@/libraries/hooks/game/use-run-random';
import { useSidewaysSteering } from '@/libraries/hooks/game/use-sideways-steering';
import { pointerToField } from '@/libraries/utilities/browser/canvas';
import layout from '@/styles/layout.module.scss';

import {
  advance,
  CELL,
  DROP,
  EXPLOSION_SECONDS,
  FIELD_HEIGHT,
  FIELD_WIDTH,
  fire,
  moveShipTo,
  newWave,
  type Play,
  POWER_KINDS,
  POWER_SECONDS,
  type PowerKind,
  RULES,
  SAUCER,
  SHIP,
  STARTING_LIVES,
} from './saucer-storm.logic';

const CANVAS_SCALE = 3;
const FIRE_KEYS = [' ', 'ArrowUp', 'w', 'W'];
const BLINKS_PER_SECOND = 8;

const COLORS = {
  blast: ['--orange-500', '#ff8a3d'],
  dome: ['--ink-800', '#cfd0dc'],
  enemyShot: ['--red-500', '#e5384f'],
  multi: ['--mint-500', '#21c08b'],
  rapid: ['--yellow-500', '#ffd23f'],
  saucerOne: ['--sun-500', '#ffc21a'],
  saucerThree: ['--cobalt-300', '#8db4ff'],
  saucerTwo: ['--flame-500', '#ff7a45'],
  ship: ['--mint-500', '#21c08b'],
  shot: ['--color-text', '#ffffff'],
  sky: ['--color-surface-sunken', '#181536'],
  spread: ['--sky-500', '#38bdf8'],
} as const;

/** One letter on each package, so the powers do not rely on colour alone. */
const POWER_LETTERS: Record<PowerKind, string> = {
  blast: 'B',
  multi: 'M',
  rapid: 'R',
  spread: 'S',
};

const POWER_BAR = { height: 4, margin: 6, width: 22 } as const;

function SaucerStorm({ difficulty, onFinish, seed }: LevelGameProps) {
  const { t } = useT();
  const random = useRunRandom(seed);
  const rules = RULES[difficulty];
  const reducedMotion = useReducedMotion();
  const canvas = useCanvasDrawing(COLORS, CANVAS_SCALE);
  const [firstPlay] = useState(() => newWave(rules, 1));
  const play = useRef<Play>(firstPlay);
  const clock = useRef(0);
  const [ending, setEnding] = useState<'lost' | 'won' | null>(null);
  const [hud, setHud] = useState({ lives: STARTING_LIVES, score: 0, wave: 1 });

  const run = useArcadeRun({
    goal: 0,
    onFinish,
    storageKey: `saucer-storm:${difficulty}`,
  });

  const { phase } = run;

  const draw = () => {
    const scene = canvas.prepare();
    if (!scene) return;
    const { colors, context } = scene;
    const current = play.current;
    context.fillStyle = colors.sky;
    context.fillRect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);

    const rowColors = [
      colors.saucerOne,
      colors.saucerTwo,
      colors.saucerTwo,
      colors.saucerThree,
      colors.saucerThree,
    ];

    const lightsShift = !reducedMotion && Math.floor(clock.current * 3) % 2 === 0 ? 2 : 0;
    current.alive.forEach((isAlive, index) => {
      if (!isAlive) return;
      const row = Math.floor(index / rules.columns);
      const column = index % rules.columns;
      const left = current.offsetX + column * CELL.width;
      const top = current.offsetY + row * CELL.height;
      const middle = left + SAUCER.width / 2;
      context.fillStyle = colors.dome;
      context.beginPath();
      context.arc(middle, top + 9, 6.5, Math.PI, 0);
      context.fill();
      context.fillStyle = rowColors[row] as string;
      context.beginPath();
      context.ellipse(middle, top + 11, SAUCER.width / 2, 5, 0, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = colors.sky;

      for (const offset of [-7, 0, 7]) {
        context.beginPath();
        context.arc(middle + offset + lightsShift - 1, top + 11.5, 1.4, 0, Math.PI * 2);
        context.fill();
      }
    });

    for (const bullet of current.bullets) {
      context.fillStyle = bullet.isExplosive ? colors.blast : colors.shot;
      context.fillRect(bullet.x - 1.5, bullet.y, 3, 10);
    }

    context.fillStyle = colors.enemyShot;
    for (const bullet of current.enemyBullets) context.fillRect(bullet.x - 2, bullet.y, 4, 10);

    for (const explosion of current.explosions) {
      const progress = explosion.age / EXPLOSION_SECONDS;
      context.globalAlpha = 1 - progress;
      context.fillStyle = colors.blast;
      context.beginPath();
      context.arc(explosion.x, explosion.y, CELL.width * (0.5 + progress), 0, Math.PI * 2);
      context.fill();
      context.globalAlpha = 1;
    }

    context.font = 'bold 12px sans-serif';
    context.textAlign = 'center';
    context.textBaseline = 'middle';

    for (const drop of current.drops) {
      context.fillStyle = colors[drop.kind];
      context.fillRect(drop.x - DROP.width / 2, drop.y, DROP.width, DROP.height);
      context.fillStyle = colors.sky;
      context.fillText(POWER_LETTERS[drop.kind], drop.x, drop.y + DROP.height / 2 + 1);
    }

    // A small bar for each power the ship has, draining as it runs out.
    POWER_KINDS.filter((kind) => current.powers[kind] > 0).forEach((kind, position) => {
      const share = Math.min(1, current.powers[kind] / POWER_SECONDS);
      const left = POWER_BAR.margin + position * (POWER_BAR.width + POWER_BAR.margin);
      context.fillStyle = colors[kind];
      context.fillRect(
        left,
        FIELD_HEIGHT - POWER_BAR.margin - POWER_BAR.height,
        POWER_BAR.width * share,
        POWER_BAR.height
      );
      context.fillText(POWER_LETTERS[kind], left + POWER_BAR.width / 2, FIELD_HEIGHT - 20);
    });

    // The ship blinks while it is protected. Reduced motion shows it dimmed instead.
    const protectedNow = current.invulnerable > 0;

    const visible =
      reducedMotion || !protectedNow || Math.floor(clock.current * BLINKS_PER_SECOND) % 2 === 0;

    if (visible) {
      context.globalAlpha = reducedMotion && protectedNow ? 0.5 : 1;
      context.fillStyle = colors.ship;
      context.beginPath();
      context.moveTo(current.shipX, SHIP.y);
      context.lineTo(current.shipX + SHIP.width / 2, SHIP.y + SHIP.height);
      context.lineTo(current.shipX, SHIP.y + SHIP.height - 4);
      context.lineTo(current.shipX - SHIP.width / 2, SHIP.y + SHIP.height);
      context.closePath();
      context.fill();
      context.globalAlpha = 1;
    }
  };

  useEffect(() => {
    draw();
  });

  const shoot = () => {
    if (phase === 'running') play.current = fire(play.current);
  };

  const { direction, hold } = useSidewaysSteering(phase === 'running');
  useWindowKey(
    'keydown',
    (event) => {
      if (!FIRE_KEYS.includes(event.key)) return;
      event.preventDefault();
      shoot();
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
    const result = advance(play.current, seconds, rules, direction.current, random);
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
          t(won ? 'play.saucerStorm.summaryWon' : 'play.saucerStorm.summaryLost', {
            best,
            score,
            wave,
          }),
        won ? 'win' : 'lose'
      );
    }
  }, phase === 'running');

  const status =
    phase === 'over'
      ? ending === 'won'
        ? { text: t('play.saucerStorm.won', { score: hud.score }), tone: 'you' as const }
        : { text: t('play.saucerStorm.lost', { score: hud.score }), tone: 'cpu' as const }
      : {
          text:
            phase === 'ready'
              ? t('play.saucerStorm.ready', { waves: rules.waves })
              : t('play.saucerStorm.playing'),
          tone: 'neutral' as const,
        };

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{ label: t('play.saucerStorm.lives'), neutral: true, score: hud.lives }}
        middle={t('play.saucerStorm.wave', { count: hud.wave, total: rules.waves })}
        you={{ label: t('play.saucerStorm.score'), score: hud.score }}
      />

      <ArcadeCanvas
        canvasRef={canvas.canvasRef}
        controls={
          phase === 'running' ? (
            <SteeringButtons onHold={hold}>
              <Button icon="up" onClick={shoot} size="sm" variant="primary">
                {t('play.saucerStorm.fire')}
              </Button>
            </SteeringButtons>
          ) : undefined
        }
        fieldHeight={FIELD_HEIGHT}
        fieldWidth={FIELD_WIDTH}
        label={t('play.saucerStorm.fieldLabel')}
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

SaucerStorm.displayName = 'SaucerStorm';

export default SaucerStorm;
