'use client';

import classNames from 'classnames';
import { useEffect, useRef, useState } from 'react';

import type { GameProps } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import ArcadeCanvas from '@/components/molecules/arcade-canvas/arcade-canvas';
import { useT } from '@/libraries/contexts/i18n-context';
import { useWindowKey } from '@/libraries/hooks/browser/use-window-key';
import { useArcadeRun } from '@/libraries/hooks/game/use-arcade-run';
import { useCanvasDrawing } from '@/libraries/hooks/game/use-canvas-drawing';
import { useGameLoop } from '@/libraries/hooks/game/use-game-loop';
import { useSideNames } from '@/libraries/hooks/game/use-side-names';
import { capturePointer, pointerToField } from '@/libraries/utilities/browser/canvas';
import { type Player, PLAYERS } from '@/libraries/utilities/game/two-player';
import layout from '@/styles/layout.module.scss';

import {
  advance,
  CENTRE_LINE,
  type Controls,
  FIELD_HEIGHT,
  FIELD_WIDTH,
  GOAL_WIDTH,
  newMatch,
  PADDLE_RADIUS,
  type PaddleControl,
  PUCK_RADIUS,
  SCORE_LIMIT,
  type TableHockeyState,
  targetControl,
} from './table-hockey.logic';
import styles from './table-hockey.module.scss';

const CANVAS_SCALE = 2;

/** A long pause in the browser must not let the puck jump across the table. */
const LONGEST_FRAME_SECONDS = 0.05;

const COLORS = {
  first: ['--color-you', '#3556ff'],
  line: ['--ink-500', '#9a93c8'],
  puck: ['--ink-950', '#f4f2ff'],
  second: ['--color-cpu', '#e0224f'],
  table: ['--color-surface-sunken', '#181536'],
} as const;

type Palette = Record<keyof typeof COLORS, string>;

type Pressed = Record<Player, Set<string>>;

const KEY_DIRECTIONS: Record<
  string,
  { horizontal: -1 | 0 | 1; player: Player; vertical: -1 | 0 | 1 }
> = {
  a: { horizontal: -1, player: 1, vertical: 0 },
  arrowdown: { horizontal: 0, player: 2, vertical: 1 },
  arrowleft: { horizontal: -1, player: 2, vertical: 0 },
  arrowright: { horizontal: 1, player: 2, vertical: 0 },
  arrowup: { horizontal: 0, player: 2, vertical: -1 },
  d: { horizontal: 1, player: 1, vertical: 0 },
  s: { horizontal: 0, player: 1, vertical: 1 },
  w: { horizontal: 0, player: 1, vertical: -1 },
};

function drawTable(context: CanvasRenderingContext2D, state: TableHockeyState, colors: Palette) {
  context.fillStyle = colors.table;
  context.fillRect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);

  context.strokeStyle = colors.line;
  context.lineWidth = 3;
  context.beginPath();
  context.moveTo(0, CENTRE_LINE);
  context.lineTo(FIELD_WIDTH, CENTRE_LINE);
  context.stroke();
  context.beginPath();
  context.arc(FIELD_WIDTH / 2, CENTRE_LINE, 44, 0, Math.PI * 2);
  context.stroke();

  context.lineWidth = 6;

  for (const [row, colour] of [
    [0, colors.first],
    [FIELD_HEIGHT, colors.second],
  ] as const) {
    context.strokeStyle = colour;
    context.beginPath();
    context.moveTo((FIELD_WIDTH - GOAL_WIDTH) / 2, row);
    context.lineTo((FIELD_WIDTH + GOAL_WIDTH) / 2, row);
    context.stroke();
  }

  for (const player of PLAYERS) {
    const paddle = state.paddles[player];
    context.fillStyle = player === 1 ? colors.first : colors.second;
    context.strokeStyle = colors.puck;
    context.lineWidth = 3;
    context.beginPath();
    context.arc(
      paddle.position.horizontal,
      paddle.position.vertical,
      PADDLE_RADIUS,
      0,
      Math.PI * 2
    );
    context.fill();
    context.stroke();
  }

  context.fillStyle = colors.puck;
  context.beginPath();
  context.arc(
    state.puck.position.horizontal,
    state.puck.position.vertical,
    PUCK_RADIUS,
    0,
    Math.PI * 2
  );
  context.fill();
}

function TableHockey({ onFinish, players }: GameProps) {
  const { t } = useT();
  const canvas = useCanvasDrawing(COLORS, CANVAS_SCALE);
  const [firstMatch] = useState(() => newMatch(1));
  const match = useRef<TableHockeyState>(firstMatch);
  const pressed = useRef<Pressed>({ 1: new Set(), 2: new Set() });
  const targets = useRef<Record<Player, null | PaddleControl>>({ 1: null, 2: null });
  const pointerOwners = useRef(new Map<number, Player>());
  const [scores, setScores] = useState(firstMatch.scores);
  const [lastGoalBy, setLastGoalBy] = useState<null | Player>(null);
  const run = useArcadeRun({ goal: 0, onFinish });
  const { phase } = run;
  const names = useSideNames({ isAgainstCpu: false, players });

  const draw = () => {
    const scene = canvas.prepare();
    if (scene) drawTable(scene.context, match.current, scene.colors);
  };

  useEffect(() => {
    draw();
  });

  // Letting go of every control when the game stops, so that nothing keeps moving after a pause.
  useEffect(() => {
    if (phase === 'running') return;
    pressed.current = { 1: new Set(), 2: new Set() };
    targets.current = { 1: null, 2: null };
    pointerOwners.current.clear();
  }, [phase]);

  const controlsNow = (): Controls => {
    const controlFor = (player: Player): PaddleControl => {
      const target = targets.current[player];
      if (target) return target;
      let horizontal = 0;
      let vertical = 0;

      for (const key of pressed.current[player]) {
        horizontal += KEY_DIRECTIONS[key]?.horizontal ?? 0;
        vertical += KEY_DIRECTIONS[key]?.vertical ?? 0;
      }

      if (horizontal === 0 && vertical === 0) return { kind: 'idle' };

      return {
        horizontal: Math.sign(horizontal) as -1 | 0 | 1,
        kind: 'direction',
        vertical: Math.sign(vertical) as -1 | 0 | 1,
      };
    };

    return { 1: controlFor(1), 2: controlFor(2) };
  };

  useWindowKey(
    'keydown',
    (event) => {
      const mapped = KEY_DIRECTIONS[event.key.toLowerCase()];
      if (!mapped) return;
      event.preventDefault();
      pressed.current[mapped.player].add(event.key.toLowerCase());
    },
    { enabled: phase === 'running' }
  );
  useWindowKey(
    'keyup',
    (event) => {
      const mapped = KEY_DIRECTIONS[event.key.toLowerCase()];
      if (mapped) pressed.current[mapped.player].delete(event.key.toLowerCase());
    },
    { enabled: phase === 'running' }
  );

  useGameLoop((deltaMs) => {
    const next = advance(
      match.current,
      Math.min(deltaMs / 1000, LONGEST_FRAME_SECONDS),
      controlsNow()
    );

    const scoreChanged =
      next.scores[1] !== match.current.scores[1] || next.scores[2] !== match.current.scores[2];

    match.current = next;
    draw();

    if (scoreChanged) {
      setScores(next.scores);
      setLastGoalBy(next.lastGoalBy);
    }

    if (next.status === 'finished' && next.winner) {
      const winner = next.winner;
      run.finish(
        next.scores[winner],
        () => t('play.tableHockey.summary', { first: next.scores[1], second: next.scores[2] }),
        winner === 1 ? 'win' : 'lose'
      );
    }
  }, phase === 'running');

  const aimAt = (event: React.PointerEvent<HTMLCanvasElement>, player: Player) => {
    const point = pointerToField(event, event.currentTarget, FIELD_WIDTH, FIELD_HEIGHT);
    targets.current[player] = targetControl(point.x, point.y);
  };

  const release = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const player = pointerOwners.current.get(event.pointerId);
    if (player === undefined) return;
    pointerOwners.current.delete(event.pointerId);
    targets.current[player] = null;
  };

  const status = (() => {
    if (phase === 'over') {
      const winner: Player = scores[1] > scores[2] ? 1 : 2;

      return {
        text: t('play.tableHockey.winner', {
          first: scores[1],
          name: names[winner],
          second: scores[2],
        }),
        tone: winner === 1 ? ('you' as const) : ('cpu' as const),
      };
    }

    if (phase === 'ready')
      return {
        text: t('play.tableHockey.ready', { limit: SCORE_LIMIT }),
        tone: 'neutral' as const,
      };

    if (lastGoalBy) {
      return {
        text: t('play.tableHockey.goal', { name: names[lastGoalBy] }),
        tone: lastGoalBy === 1 ? ('you' as const) : ('cpu' as const),
      };
    }

    return { text: t('play.tableHockey.running'), tone: 'neutral' as const };
  })();

  return (
    <div className={classNames(layout.stack, styles.root)}>
      <ScoreBoard
        cpu={{ label: names[2], score: scores[2] }}
        middle={t('play.tableHockey.firstTo', { limit: SCORE_LIMIT })}
        you={{ label: names[1], score: scores[1] }}
      />

      <ArcadeCanvas
        canvasRef={canvas.canvasRef}
        fieldHeight={FIELD_HEIGHT}
        fieldWidth={FIELD_WIDTH}
        label={t('play.tableHockey.fieldLabel')}
        onPause={run.pause}
        onPointerCancel={release}
        onPointerDown={(event) => {
          if (phase !== 'running') return;
          capturePointer(event);
          const point = pointerToField(event, event.currentTarget, FIELD_WIDTH, FIELD_HEIGHT);
          // Each finger steers the paddle of the half of the table it touched first.
          const player: Player = point.y < CENTRE_LINE ? 2 : 1;
          pointerOwners.current.set(event.pointerId, player);
          aimAt(event, player);
        }}
        onPointerMove={(event) => {
          const player = pointerOwners.current.get(event.pointerId);
          if (player !== undefined) aimAt(event, player);
        }}
        onPointerUp={release}
        onResume={run.resume}
        onStart={run.start}
        phase={phase}
        scale={CANVAS_SCALE}
      />

      <p className={layout.hint}>
        {t('play.tableHockey.controlsHint', { first: names[1], second: names[2] })}
      </p>

      <StatusLine tone={status.tone}>{status.text}</StatusLine>
    </div>
  );
}

TableHockey.displayName = 'TableHockey';

export default TableHockey;
