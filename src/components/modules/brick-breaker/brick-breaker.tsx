'use client';

import { useEffect, useRef, useState } from 'react';

import type { GameProps } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import Button from '@/components/molecules/button/button';
import StartGate from '@/components/molecules/start-gate/start-gate';
import { useT } from '@/libraries/contexts/i18n-context';
import { useGameLoop } from '@/libraries/hooks/use-game-loop';
import { useLater } from '@/libraries/hooks/use-later';
import { useWindowKey } from '@/libraries/hooks/use-window-key';
import layout from '@/styles/layout.module.scss';

import {
  advance,
  BALL_RADIUS,
  ballSpeed,
  BRICK_HEIGHT,
  BRICK_WIDTH,
  clampPaddle,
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
  restingBall,
  RULES,
  STARTING_LIVES,
} from './brick-breaker.logic';
import styles from './brick-breaker.module.scss';

const CANVAS_SCALE = 4;
const FINISH_DELAY_MS = 600;
const MOVE_KEYS: Record<string, number> = { a: -1, ArrowLeft: -1, ArrowRight: 1, d: 1 };

/** One colour per brick row, repeating, taken from the category palette. */
const ROW_COLORS = [
  '--cat-bluff',
  '--cat-quick',
  '--cat-trivia',
  '--cat-world',
  '--cat-word',
  '--cat-brain',
];

interface Palette {
  ball: string;
  court: string;
  paddle: string;
  rows: string[];
}

function BrickBreaker({ difficulty, onFinish }: GameProps) {
  const { t } = useT();
  const later = useLater();
  const rules = RULES[difficulty];
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const palette = useRef<null | Palette>(null);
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
    const { ball, bricks, paddleX } = play.current;
    context.setTransform(CANVAS_SCALE, 0, 0, CANVAS_SCALE, 0, 0);
    context.fillStyle = colors.court;
    context.fillRect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);
    for (const brick of bricks) {
      if (!brick.alive) continue;
      context.fillStyle = colors.rows[brick.row % colors.rows.length] as string;
      context.fillRect(brick.x, brick.y, BRICK_WIDTH, BRICK_HEIGHT);
    }
    context.fillStyle = colors.paddle;
    context.fillRect(paddleX - rules.paddleWidth / 2, PADDLE_Y, rules.paddleWidth, PADDLE_HEIGHT);
    context.fillStyle = colors.ball;
    context.beginPath();
    context.arc(ball.x, ball.y, BALL_RADIUS, 0, Math.PI * 2);
    context.fill();
  };

  // Read the theme colours once, then paint the first frame.
  useEffect(() => {
    const computed = getComputedStyle(document.documentElement);
    const read = (name: string, fallback: string) =>
      computed.getPropertyValue(name).trim() || fallback;
    palette.current = {
      ball: read('--color-text', '#ffffff'),
      court: read('--color-surface-sunken', '#181536'),
      paddle: read('--color-you', '#3556ff'),
      rows: ROW_COLORS.map((name) => read(name, '#7a4ef0')),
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
          summary: t(outcome === 'win' ? 'play.brickBreaker.won' : 'play.brickBreaker.lost', {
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
    const result = advance({ ...play.current, paddleX: moved }, seconds, rules.paddleWidth, level);
    play.current = result.play;
    if (result.play.score !== score) setScore(result.play.score);

    if (result.events.includes('floor')) {
      const remaining = lives - 1;
      setLives(remaining);
      setLaunched(false);
      if (remaining <= 0) {
        finish('lose', result.play.score);
      } else {
        play.current = { ...result.play, ball: restingBall(result.play.paddleX), waiting: true };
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
      ? { text: t('play.brickBreaker.won', { score }), tone: 'you' as const }
      : phase === 'lost'
        ? { text: t('play.brickBreaker.lost', { score }), tone: 'cpu' as const }
        : {
            text: launched ? t('play.brickBreaker.hint') : t('play.brickBreaker.launchHint'),
            tone: 'neutral' as const,
          };

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{ label: t('play.brickBreaker.lives'), neutral: true, score: lives }}
        middle={t('play.brickBreaker.level', { count: level, total: LEVEL_COUNT })}
        you={{ label: t('play.brickBreaker.score'), score }}
      />
      <StartGate
        className={styles.gate}
        isWaiting={phase === 'ready'}
        label={t('play.brickBreaker.start')}
        onStart={() => setPhase('running')}
      >
        <div aria-label={t('play.brickBreaker.canvasLabel')} role="group">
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
      {running && !launched && (
        <div className={layout.center}>
          <Button icon="play" onClick={startPlay} size="sm" variant="secondary">
            {t('play.brickBreaker.launch')}
          </Button>
        </div>
      )}
    </div>
  );
}

BrickBreaker.displayName = 'BrickBreaker';

export default BrickBreaker;
