'use client';

import { useEffect, useRef, useState } from 'react';

import type { LevelGameProps } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import Button from '@/components/molecules/button/button';
import StartGate from '@/components/molecules/start-gate/start-gate';
import { useT } from '@/libraries/contexts/i18n-context';
import { useLater } from '@/libraries/hooks/browser/use-later';
import { useStoredText } from '@/libraries/hooks/browser/use-stored-text';
import { useWindowKey } from '@/libraries/hooks/browser/use-window-key';
import { useGameLoop } from '@/libraries/hooks/game/use-game-loop';
import { PALETTE_KEY } from '@/libraries/utilities/browser/theme';
import layout from '@/styles/layout.module.scss';

import {
  advance,
  ballRadius,
  ballSpeed,
  BRICK_HEIGHT,
  BRICK_WIDTH,
  clampPaddle,
  DROP,
  EXPLOSION_SECONDS,
  FIELD_HEIGHT,
  FIELD_WIDTH,
  launch,
  LEVEL_COUNT,
  levelCleared,
  newLevel,
  PADDLE_HEIGHT,
  PADDLE_SPEED,
  PADDLE_Y,
  type Play,
  POWER_KINDS,
  POWER_SECONDS,
  type PowerKind,
  RULES,
  serveAgain,
  STARTING_LIVES,
  TIMED_POWERS,
} from './ball-and-bricks.logic';
import styles from './ball-and-bricks.module.scss';

const CANVAS_SCALE = 4;
const FINISH_DELAY_MS = 600;
const MOVE_KEYS: Record<string, number> = { a: -1, ArrowLeft: -1, ArrowRight: 1, d: 1 };

/** The colours of the bricks, taken from the category palette. They run in slanted stripes. */
const BRICK_COLORS = [
  '--cat-bluff',
  '--cat-quick',
  '--cat-trivia',
  '--cat-world',
  '--cat-word',
  '--cat-brain',
];

/** One letter on each package, so the powers do not rely on colour alone. */
const POWER_LETTERS: Record<PowerKind, string> = { big: 'B', blast: 'E', fire: 'F', multi: 'M' };

const POWER_COLORS: Record<PowerKind, [string, string]> = {
  big: ['--sky-500', '#38bdf8'],
  blast: ['--red-500', '#e5384f'],
  fire: ['--orange-500', '#ff8a3d'],
  multi: ['--mint-500', '#21c08b'],
};

const POWER_BAR = { height: 1.2, margin: 2, width: 9 } as const;

interface Palette {
  ball: string;
  bricks: string[];
  court: string;
  paddle: string;
  powers: Record<PowerKind, string>;
}

function BallAndBricks({ difficulty, onFinish }: LevelGameProps) {
  const { t } = useT();
  const later = useLater();
  const rules = RULES[difficulty];
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const palette = useRef<null | Palette>(null);
  // Drawn again in the new colours when the palette changes.
  useStoredText(PALETTE_KEY);
  const play = useRef<Play>(newLevel(1, 0));
  const direction = useRef(0);
  const [level, setLevel] = useState(1);
  const [lives, setLives] = useState(STARTING_LIVES);
  const [score, setScore] = useState(0);
  const [launched, setLaunched] = useState(false);
  const [phase, setPhase] = useState<'lost' | 'ready' | 'running' | 'won'>('ready');
  const running = phase === 'running';

  const draw = () => {
    const canvas = canvasRef.current;
    const colors = palette.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context || !colors) return;
    const current = play.current;
    const { balls, bricks, drops, explosions, paddleX, powers } = current;
    context.setTransform(CANVAS_SCALE, 0, 0, CANVAS_SCALE, 0, 0);
    context.fillStyle = colors.court;
    context.fillRect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);

    for (const brick of bricks) {
      if (!brick.alive) continue;
      context.fillStyle = colors.bricks[
        (brick.row + brick.column) % colors.bricks.length
      ] as string;
      context.fillRect(brick.x, brick.y, BRICK_WIDTH, BRICK_HEIGHT);
    }

    context.fillStyle = colors.paddle;
    context.fillRect(paddleX - rules.paddleWidth / 2, PADDLE_Y, rules.paddleWidth, PADDLE_HEIGHT);

    for (const explosion of explosions) {
      const progress = explosion.age / EXPLOSION_SECONDS;
      context.globalAlpha = 1 - progress;
      context.fillStyle = colors.powers.blast;
      context.beginPath();
      context.arc(explosion.x, explosion.y, BRICK_WIDTH * (0.5 + progress), 0, Math.PI * 2);
      context.fill();
      context.globalAlpha = 1;
    }

    const radius = ballRadius(current);
    const ballColor = powers.fire > 0 ? colors.powers.fire : colors.ball;

    for (const ball of balls) {
      context.fillStyle = ballColor;
      context.beginPath();
      context.arc(ball.x, ball.y, radius, 0, Math.PI * 2);
      context.fill();

      if (powers.blast > 0) {
        context.strokeStyle = colors.powers.blast;
        context.lineWidth = 0.8;
        context.stroke();
      }
    }

    context.font = 'bold 4.5px sans-serif';
    context.textAlign = 'center';
    context.textBaseline = 'middle';

    for (const drop of drops) {
      context.fillStyle = colors.powers[drop.kind];
      context.fillRect(drop.x - DROP.width / 2, drop.y, DROP.width, DROP.height);
      context.fillStyle = colors.court;
      context.fillText(POWER_LETTERS[drop.kind], drop.x, drop.y + DROP.height / 2 + 0.3);
    }

    // A small bar for each running power, draining as it runs out.
    TIMED_POWERS.filter((kind) => powers[kind] > 0).forEach((kind, position) => {
      const left = POWER_BAR.margin + position * (POWER_BAR.width + POWER_BAR.margin);
      const share = Math.min(1, powers[kind] / POWER_SECONDS);
      context.fillStyle = colors.powers[kind];
      context.fillRect(left, 2, POWER_BAR.width * share, POWER_BAR.height);
      context.fillText(POWER_LETTERS[kind], left + POWER_BAR.width / 2, 6.5);
    });
  };

  // Read the theme colours once, then paint the first frame.
  useEffect(() => {
    const computed = getComputedStyle(canvasRef.current ?? document.documentElement);

    const read = (name: string, fallback: string) =>
      computed.getPropertyValue(name).trim() || fallback;

    palette.current = {
      ball: read('--color-text', '#ffffff'),
      bricks: BRICK_COLORS.map((name) => read(name, '#7a4ef0')),
      court: read('--color-surface-sunken', '#181536'),
      paddle: read('--color-you', '#3556ff'),
      powers: Object.fromEntries(
        POWER_KINDS.map((kind) => [kind, read(...POWER_COLORS[kind])])
      ) as Record<PowerKind, string>,
    };
    draw();
  });

  const startPlay = () => {
    if (!play.current.waiting) return;
    play.current = launch(play.current, ballSpeed(rules, level), (Math.random() - 0.5) * 0.7);
    setLaunched(true);
  };

  useWindowKey(
    'keydown',
    (event) => {
      if (event.key === ' ' || event.key === 'ArrowUp') {
        event.preventDefault();
        startPlay();

        return;
      }

      const value = MOVE_KEYS[event.key];
      if (value === undefined) return;
      event.preventDefault();
      direction.current = value;
    },
    { enabled: running }
  );

  useWindowKey(
    'keyup',
    (event) => {
      if (event.key in MOVE_KEYS) direction.current = 0;
    },
    { enabled: running }
  );

  const steerWithPointer = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!running) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const target = ((event.clientX - bounds.left) / bounds.width) * FIELD_WIDTH;
    play.current = { ...play.current, paddleX: clampPaddle(target, rules.paddleWidth) };
  };

  const finish = (outcome: 'lose' | 'win', finalScore: number) => {
    setPhase(outcome === 'win' ? 'won' : 'lost');
    later(
      () =>
        onFinish({
          outcome,
          summary: t(outcome === 'win' ? 'play.ballAndBricks.won' : 'play.ballAndBricks.lost', {
            score: finalScore,
          }),
        }),
      FINISH_DELAY_MS
    );
  };

  useGameLoop((deltaMs) => {
    const seconds = deltaMs / 1000;

    const moved = clampPaddle(
      play.current.paddleX + direction.current * PADDLE_SPEED * seconds,
      rules.paddleWidth
    );

    const result = advance(
      { ...play.current, paddleX: moved },
      seconds,
      rules.paddleWidth,
      level,
      rules.dropChance
    );

    play.current = result.play;
    if (result.play.score !== score) setScore(result.play.score);

    if (result.events.includes('floor')) {
      const remaining = lives - 1;
      setLives(remaining);
      setLaunched(false);

      if (remaining <= 0) {
        finish('lose', result.play.score);
      } else {
        play.current = serveAgain(result.play);
      }
    } else if (levelCleared(result.play)) {
      if (level >= LEVEL_COUNT) {
        finish('win', result.play.score);
      } else {
        setLevel(level + 1);
        setLaunched(false);
        play.current = newLevel(level + 1, result.play.score);
      }
    }

    draw();
  }, running);

  const status =
    phase === 'won'
      ? { text: t('play.ballAndBricks.won', { score }), tone: 'you' as const }
      : phase === 'lost'
        ? { text: t('play.ballAndBricks.lost', { score }), tone: 'cpu' as const }
        : {
            text: launched ? t('play.ballAndBricks.hint') : t('play.ballAndBricks.launchHint'),
            tone: 'neutral' as const,
          };

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{ label: t('play.ballAndBricks.lives'), neutral: true, score: lives }}
        middle={t('play.ballAndBricks.level', { count: level, total: LEVEL_COUNT })}
        you={{ label: t('play.ballAndBricks.score'), score }}
      />

      <StartGate
        className={styles.gate}
        isScreen
        isWaiting={phase === 'ready'}
        label={t('play.ballAndBricks.start')}
        onStart={() => setPhase('running')}
      >
        <div aria-label={t('play.ballAndBricks.canvasLabel')} role="group">
          <canvas
            aria-hidden="true"
            className={styles.canvas}
            height={FIELD_HEIGHT * CANVAS_SCALE}
            onPointerDown={(event) => {
              steerWithPointer(event);
              startPlay();
            }}
            onPointerMove={steerWithPointer}
            ref={canvasRef}
            width={FIELD_WIDTH * CANVAS_SCALE}
          />
        </div>
      </StartGate>

      <StatusLine tone={status.tone}>{status.text}</StatusLine>

      <div className={layout.actionSlot}>
        {running && !launched && (
          <Button icon="play" onClick={startPlay} size="sm" variant="start">
            {t('play.ballAndBricks.launch')}
          </Button>
        )}
      </div>
    </div>
  );
}

BallAndBricks.displayName = 'BallAndBricks';

export default BallAndBricks;
