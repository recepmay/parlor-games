'use client';

import { useEffect, useRef, useState } from 'react';

import type { GameProps } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import StartGate from '@/components/molecules/start-gate/start-gate';
import { useT } from '@/libraries/contexts/i18n-context';
import { useLater } from '@/libraries/hooks/browser/use-later';
import { useStoredText } from '@/libraries/hooks/browser/use-stored-text';
import { useWindowKey } from '@/libraries/hooks/browser/use-window-key';
import { useGameLoop } from '@/libraries/hooks/game/use-game-loop';
import { useSideNames } from '@/libraries/hooks/game/use-side-names';
import { PALETTE_KEY } from '@/libraries/utilities/browser/theme';
import layout from '@/styles/layout.module.scss';

import {
  BALL_RADIUS,
  centreOn,
  clampPaddle,
  COURT_HEIGHT,
  COURT_WIDTH,
  CPU_PROFILES,
  cpuTarget,
  moveToward,
  newGame,
  PADDLE_HEIGHT,
  PADDLE_MARGIN,
  PADDLE_SPEED,
  PADDLE_WIDTH,
  type PaddleDuelState,
  rollAimOffset,
  step,
  winner,
  WINNING_SCORE,
} from './paddle-duel.logic';
import styles from './paddle-duel.module.scss';

const CANVAS_SCALE = 4;
const FINISH_DELAY_MS = 600;
const LEFT_KEYS: Record<string, number> = { s: 1, w: -1 };
const RIGHT_KEYS: Record<string, number> = { ArrowDown: 1, ArrowUp: -1 };

interface Palette {
  ball: string;
  court: string;
  cpu: string;
  line: string;
  you: string;
}

function PaddleDuel({ difficulty, mode, onFinish, players }: GameProps) {
  const { t } = useT();
  const later = useLater();
  const local = mode === 'local';
  const profile = CPU_PROFILES[difficulty];
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const palette = useRef<null | Palette>(null);
  // Drawn again in the new colours when the palette changes.
  useStoredText(PALETTE_KEY);
  const state = useRef<PaddleDuelState>(newGame());
  const aimOffset = useRef(0);
  const pressed = useRef({ left: 0, right: 0 });
  const [scores, setScores] = useState<PaddleDuelState['scores']>({ left: 0, right: 0 });
  const [phase, setPhase] = useState<'over' | 'ready' | 'running'>('ready');
  const running = phase === 'running';

  const { 1: left, 2: right } = useSideNames({ isAgainstCpu: !local, players });
  const names = { left, right };

  const draw = () => {
    const canvas = canvasRef.current;
    const colors = palette.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context || !colors) return;
    const { ball, left, right } = state.current;
    context.setTransform(CANVAS_SCALE, 0, 0, CANVAS_SCALE, 0, 0);
    context.fillStyle = colors.court;
    context.fillRect(0, 0, COURT_WIDTH, COURT_HEIGHT);
    context.fillStyle = colors.line;

    for (let dash = 0; dash < COURT_HEIGHT; dash += 8) {
      context.fillRect(COURT_WIDTH / 2 - 0.5, dash + 1, 1, 4);
    }

    context.fillStyle = colors.you;
    context.fillRect(PADDLE_MARGIN, left, PADDLE_WIDTH, PADDLE_HEIGHT);
    context.fillStyle = colors.cpu;
    context.fillRect(
      COURT_WIDTH - PADDLE_MARGIN - PADDLE_WIDTH,
      right,
      PADDLE_WIDTH,
      PADDLE_HEIGHT
    );
    context.fillStyle = colors.ball;
    context.beginPath();
    context.arc(ball.x, ball.y, BALL_RADIUS, 0, Math.PI * 2);
    context.fill();
  };

  // Read the theme colours once, then paint the first frame.
  useEffect(() => {
    const computed = getComputedStyle(canvasRef.current ?? document.documentElement);

    const read = (name: string, fallback: string) =>
      computed.getPropertyValue(name).trim() || fallback;

    palette.current = {
      ball: read('--color-text', '#ffffff'),
      court: read('--color-surface-sunken', '#181536'),
      cpu: read('--color-cpu', '#ef3340'),
      line: read('--color-control-border', '#4d477f'),
      you: read('--color-you', '#3556ff'),
    };
    draw();
  });

  useWindowKey(
    'keydown',
    (event) => {
      const leftValue = LEFT_KEYS[event.key];
      const rightValue = RIGHT_KEYS[event.key];
      if (leftValue === undefined && rightValue === undefined) return;
      event.preventDefault();
      // Against the CPU every key steers your paddle. Locally the keys are split between players.
      if (leftValue !== undefined) pressed.current.left = leftValue;

      if (rightValue !== undefined) {
        if (local) pressed.current.right = rightValue;
        else pressed.current.left = rightValue;
      }
    },
    { enabled: running }
  );

  useWindowKey(
    'keyup',
    (event) => {
      if (event.key in LEFT_KEYS) pressed.current.left = 0;

      if (event.key in RIGHT_KEYS) {
        if (local) pressed.current.right = 0;
        else pressed.current.left = 0;
      }
    },
    { enabled: running }
  );

  const steerWithPointer = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!running) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const height = ((event.clientY - bounds.top) / bounds.height) * COURT_HEIGHT;
    const onRightHalf = event.clientX - bounds.left > bounds.width / 2;
    if (local && onRightHalf) state.current = { ...state.current, right: centreOn(height) };
    else state.current = { ...state.current, left: centreOn(height) };
  };

  useGameLoop((deltaMs) => {
    const seconds = deltaMs / 1000;
    const current = state.current;
    let { left, right } = current;
    left = clampPaddle(left + pressed.current.left * PADDLE_SPEED * seconds);
    if (local) right = clampPaddle(right + pressed.current.right * PADDLE_SPEED * seconds);
    else
      right = moveToward(right, cpuTarget(current.ball, aimOffset.current), profile.speed, seconds);

    const next = step({ ...current, left, right }, seconds);

    if (next.scores.left !== current.scores.left || next.scores.right !== current.scores.right) {
      aimOffset.current = rollAimOffset(profile);
      setScores(next.scores);
    }

    state.current = next;
    draw();

    if (winner(next)) {
      setPhase('over');

      const summary = t('play.paddleDuel.summary', {
        nameOne: names.left,
        nameTwo: names.right,
        pointsOne: next.scores.left,
        pointsTwo: next.scores.right,
      });

      later(
        () => onFinish({ outcome: next.scores.left > next.scores.right ? 'win' : 'lose', summary }),
        FINISH_DELAY_MS
      );
    }
  }, running);

  const leader =
    scores.left >= WINNING_SCORE ? 'left' : scores.right >= WINNING_SCORE ? 'right' : null;

  const status = leader
    ? {
        text: t('play.paddleDuel.winner', { name: names[leader] }),
        tone: leader === 'left' ? ('you' as const) : ('cpu' as const),
      }
    : {
        text: local
          ? t('play.paddleDuel.hintLocal', { first: names.left, second: names.right })
          : t('play.paddleDuel.hint'),
        tone: 'neutral' as const,
      };

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{ label: names.right, score: scores.right }}
        middle={t('play.paddleDuel.firstTo', { count: WINNING_SCORE })}
        you={{ label: names.left, score: scores.left }}
      />

      <StartGate
        className={styles.gate}
        isScreen
        isWaiting={phase === 'ready'}
        label={t('play.paddleDuel.start')}
        onStart={() => setPhase('running')}
      >
        <div aria-label={t('play.paddleDuel.canvasLabel')} role="group">
          <canvas
            aria-hidden="true"
            className={styles.canvas}
            height={COURT_HEIGHT * CANVAS_SCALE}
            onPointerDown={steerWithPointer}
            onPointerMove={steerWithPointer}
            ref={canvasRef}
            width={COURT_WIDTH * CANVAS_SCALE}
          />
        </div>
      </StartGate>

      <StatusLine tone={status.tone}>{status.text}</StatusLine>
    </div>
  );
}

PaddleDuel.displayName = 'Paddle Duel';

export default PaddleDuel;
