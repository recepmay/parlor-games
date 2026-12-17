'use client';

import classNames from 'classnames';
import { useRef, useState } from 'react';

import type { GameProps } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import Button from '@/components/molecules/button/button';
import StartGate from '@/components/molecules/start-gate/start-gate';
import { useT } from '@/libraries/contexts/i18n-context';
import { useGameLoop } from '@/libraries/hooks/use-game-loop';
import { useWindowKey } from '@/libraries/hooks/use-window-key';
import layout from '@/styles/layout.module.scss';

import {
  GRID_COLUMNS,
  GRID_ROWS,
  type Heading,
  LEVELS,
  newGame,
  samePoint,
  type SnakeState,
  step,
  turn,
} from './snake-run.logic';
import styles from './snake-run.module.scss';

const KEY_HEADINGS: Record<string, Heading> = {
  a: 'left',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'up',
  d: 'right',
  s: 'down',
  w: 'up',
};

function SnakeRun({ difficulty, onFinish }: GameProps) {
  const { t } = useT();
  const level = LEVELS[difficulty];
  const [state, setState] = useState<SnakeState>(newGame);
  const [phase, setPhase] = useState<'over' | 'ready' | 'running'>('ready');
  const running = phase === 'running';
  const wanted = useRef<Heading>('right');
  const elapsed = useRef(0);

  const steer = (heading: Heading) => {
    wanted.current = turn(state.heading, heading, state.snake.length);
  };

  useWindowKey(
    'keydown',
    (event) => {
      const heading = KEY_HEADINGS[event.key];
      if (!heading) return;
      event.preventDefault();
      steer(heading);
    },
    { enabled: running }
  );

  useGameLoop((deltaTime) => {
    elapsed.current += deltaTime;
    if (elapsed.current < level.stepMs) return;
    elapsed.current = 0;
    const next = step(state, wanted.current);
    setState(next);
    if (next.status === 'crashed') {
      setPhase('over');
      onFinish({ outcome: 'lose', summary: t('play.snakeRun.crashed', { count: next.eaten }) });
    } else if (next.eaten >= level.apples) {
      setPhase('over');
      onFinish({ outcome: 'win', summary: t('play.snakeRun.won', { count: next.eaten }) });
    }
  }, running);

  const cells = Array.from({ length: GRID_COLUMNS * GRID_ROWS }, (_, index) => ({
    x: index % GRID_COLUMNS,
    y: Math.floor(index / GRID_COLUMNS),
  }));

  return (
    <div
      className={layout.stack}
      style={{ '--grid-columns': GRID_COLUMNS, '--grid-rows': GRID_ROWS } as React.CSSProperties}
    >
      <ScoreBoard
        cpu={{ label: t('play.snakeRun.goal'), neutral: true, score: level.apples }}
        middle={t('play.snakeRun.title')}
        you={{ label: t('play.snakeRun.apples'), score: state.eaten }}
      />
      <StartGate
        className={styles.gate}
        isWaiting={phase === 'ready'}
        label={t('play.snakeRun.start')}
        onStart={() => setPhase('running')}
      >
        <div aria-label={t('play.snakeRun.boardLabel')} className={styles.board} role="img">
          {cells.map((cell) => (
            <span
              className={classNames(
                styles.cell,
                state.snake.some((part) => samePoint(part, cell)) && styles.body,
                samePoint(state.snake[0] ?? { x: -1, y: -1 }, cell) && styles.head,
                samePoint(state.apple, cell) && styles.apple,
                state.mouse && samePoint(state.mouse.at, cell) && styles.mouse
              )}
              key={`${cell.x}-${cell.y}`}
            />
          ))}
        </div>
      </StartGate>
      <StatusLine>{t('play.snakeRun.hint', { count: level.apples })}</StatusLine>
      <div className={styles.pad}>
        <Button icon="up" onClick={() => steer('up')} size="sm" variant="secondary">
          {t('play.snakeRun.up')}
        </Button>
        <Button icon="back" onClick={() => steer('left')} size="sm" variant="secondary">
          {t('play.snakeRun.left')}
        </Button>
        <Button icon="down" onClick={() => steer('down')} size="sm" variant="secondary">
          {t('play.snakeRun.down')}
        </Button>
        <Button icon="next" onClick={() => steer('right')} size="sm" variant="secondary">
          {t('play.snakeRun.right')}
        </Button>
      </div>
    </div>
  );
}

SnakeRun.displayName = 'SnakeRun';

export default SnakeRun;
