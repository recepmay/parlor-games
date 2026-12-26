'use client';

import { useEffect, useRef, useState } from 'react';

import type { LevelGameProps } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import ArcadeCanvas from '@/components/molecules/arcade-canvas/arcade-canvas';
import { useT } from '@/libraries/contexts/i18n-context';
import { useWindowKey } from '@/libraries/hooks/browser/use-window-key';
import { useArcadeRun } from '@/libraries/hooks/game/use-arcade-run';
import { useCanvasDrawing } from '@/libraries/hooks/game/use-canvas-drawing';
import { useGameLoop } from '@/libraries/hooks/game/use-game-loop';
import { useRunRandom } from '@/libraries/hooks/game/use-run-random';
import { pointerToField } from '@/libraries/utilities/browser/canvas';
import layout from '@/styles/layout.module.scss';

import {
  advance,
  COLUMN_WIDTH,
  columnOfKey,
  COLUMNS,
  FIELD_HEIGHT,
  FIELD_WIDTH,
  newPlay,
  type Play,
  ROW_HEIGHT,
  RULES,
  tapAt,
  tapColumn,
} from './tap-the-tiles.logic';

const CANVAS_SCALE = 2;
const TILE_GAP = 2;

const TILE_CORNER = 12;

const COLORS = {
  failure: ['--red-500', '#e5384f'],
  field: ['--color-surface-sunken', '#181536'],
  line: ['--color-control-border', '#5a559c'],
  tapped: ['--ink-200', '#45455b'],
  tile: ['--mint-500', '#21c08b'],
} as const;

function TapTheTiles({ difficulty, onFinish, seed }: LevelGameProps) {
  const { t } = useT();
  const random = useRunRandom(seed);
  const rules = RULES[difficulty];
  const canvas = useCanvasDrawing(COLORS, CANVAS_SCALE);
  const [firstPlay] = useState(() => newPlay(random));
  const play = useRef<Play>(firstPlay);
  const [score, setScore] = useState(0);
  const [failure, setFailure] = useState<'missed' | 'wrong' | null>(null);

  const run = useArcadeRun({
    goal: rules.goal,
    onFinish,
    storageKey: `tap-the-tiles:${difficulty}`,
  });

  const { phase } = run;

  const draw = () => {
    const scene = canvas.prepare();
    if (!scene) return;
    const { colors, context } = scene;
    const current = play.current;
    context.fillStyle = colors.field;
    context.fillRect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);
    context.fillStyle = colors.line;
    for (let column = 1; column < COLUMNS; column++)
      context.fillRect(column * COLUMN_WIDTH - 0.5, 0, 1, FIELD_HEIGHT);

    for (const row of current.rows) {
      context.fillRect(0, row.y - 0.5, FIELD_WIDTH, 1);
      context.fillStyle = row.tapped ? colors.tapped : colors.tile;
      context.beginPath();
      context.roundRect(
        row.column * COLUMN_WIDTH + TILE_GAP,
        row.y + TILE_GAP,
        COLUMN_WIDTH - TILE_GAP * 2,
        ROW_HEIGHT - TILE_GAP * 2,
        TILE_CORNER
      );
      context.fill();
      context.fillStyle = colors.line;
    }

    if (current.failure) {
      context.fillStyle = colors.failure;
      context.fillRect(
        current.failure.column * COLUMN_WIDTH + TILE_GAP,
        current.failure.y + TILE_GAP,
        COLUMN_WIDTH - TILE_GAP * 2,
        ROW_HEIGHT - TILE_GAP * 2
      );
    }
  };

  useEffect(() => {
    draw();
  });

  const afterTap = (result: ReturnType<typeof tapAt>) => {
    play.current = result.play;
    setScore(result.play.score);
    draw();
    endIfLost(result.play);
  };

  const endIfLost = (current: Play) => {
    if (current.status !== 'lost' || !current.failure) return;
    setFailure(current.failure.kind);
    run.finish(current.score, (best) =>
      t('play.tapTheTiles.summary', { best, score: current.score })
    );
  };

  useWindowKey(
    'keydown',
    (event) => {
      const column = columnOfKey(event.key);
      if (column === null || event.repeat) return;
      event.preventDefault();
      afterTap(tapColumn(play.current, column));
    },
    { enabled: phase === 'running' }
  );

  useGameLoop((deltaMs) => {
    const result = advance(play.current, deltaMs / 1000, rules, random);
    play.current = result.play;
    draw();
    endIfLost(result.play);
  }, phase === 'running');

  const status =
    phase === 'over'
      ? {
          text: t(failure === 'wrong' ? 'play.tapTheTiles.wrong' : 'play.tapTheTiles.missed', {
            score,
          }),
          tone: score >= rules.goal ? ('you' as const) : ('cpu' as const),
        }
      : {
          text:
            phase === 'ready'
              ? t('play.tapTheTiles.ready', { goal: rules.goal })
              : t('play.tapTheTiles.playing'),
          tone: 'neutral' as const,
        };

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{ label: t('play.tapTheTiles.best'), neutral: true, score: run.best }}
        you={{ label: t('play.tapTheTiles.score'), score }}
      />

      <ArcadeCanvas
        canvasRef={canvas.canvasRef}
        fieldHeight={FIELD_HEIGHT}
        fieldWidth={FIELD_WIDTH}
        label={t('play.tapTheTiles.fieldLabel')}
        onPause={run.pause}
        onPointerDown={(event) => {
          if (phase !== 'running') return;
          const point = pointerToField(event, event.currentTarget, FIELD_WIDTH, FIELD_HEIGHT);
          afterTap(tapAt(play.current, point.x, point.y));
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

TapTheTiles.displayName = 'TapTheTiles';

export default TapTheTiles;
