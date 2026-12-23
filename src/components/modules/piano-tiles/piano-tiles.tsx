'use client';

import { useEffect, useRef, useState } from 'react';

import type { LevelGameProps } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import ArcadeCanvas from '@/components/molecules/arcade-canvas/arcade-canvas';
import { useT } from '@/libraries/contexts/i18n-context';
import { useArcadeRun } from '@/libraries/hooks/use-arcade-run';
import { useCanvasDrawing } from '@/libraries/hooks/use-canvas-drawing';
import { useGameLoop } from '@/libraries/hooks/use-game-loop';
import { useRunRandom } from '@/libraries/hooks/use-run-random';
import { useWindowKey } from '@/libraries/hooks/use-window-key';
import { pointerToField } from '@/libraries/utilities/canvas';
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
} from './piano-tiles.logic';

const CANVAS_SCALE = 2;
const TILE_GAP = 2;

const COLORS = {
  failure: ['--red-500', '#e5384f'],
  line: ['--color-control-border', '#5a559c'],
  paper: ['--ink-900', '#e6e3fa'],
  tapped: ['--cobalt-300', '#8db4ff'],
  tile: ['--mist-100', '#131030'],
} as const;

function PianoTiles({ difficulty, onFinish, seed }: LevelGameProps) {
  const { t } = useT();
  const random = useRunRandom(seed);
  const rules = RULES[difficulty];
  const canvas = useCanvasDrawing(COLORS, CANVAS_SCALE);
  const [firstPlay] = useState(() => newPlay(random));
  const play = useRef<Play>(firstPlay);
  const [score, setScore] = useState(0);
  const [failure, setFailure] = useState<'missed' | 'wrong' | null>(null);
  const run = useArcadeRun({ goal: rules.goal, onFinish, storageKey: `piano-tiles:${difficulty}` });
  const { phase } = run;

  const draw = () => {
    const scene = canvas.prepare();
    if (!scene) return;
    const { colors, context } = scene;
    const current = play.current;
    context.fillStyle = colors.paper;
    context.fillRect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);
    context.fillStyle = colors.line;
    for (let column = 1; column < COLUMNS; column++)
      context.fillRect(column * COLUMN_WIDTH - 0.5, 0, 1, FIELD_HEIGHT);
    for (const row of current.rows) {
      context.fillRect(0, row.y - 0.5, FIELD_WIDTH, 1);
      context.fillStyle = row.tapped ? colors.tapped : colors.tile;
      context.fillRect(
        row.column * COLUMN_WIDTH + TILE_GAP,
        row.y + TILE_GAP,
        COLUMN_WIDTH - TILE_GAP * 2,
        ROW_HEIGHT - TILE_GAP * 2
      );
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
      t('play.pianoTiles.summary', { best, score: current.score })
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
          text: t(failure === 'wrong' ? 'play.pianoTiles.wrong' : 'play.pianoTiles.missed', {
            score,
          }),
          tone: score >= rules.goal ? ('you' as const) : ('cpu' as const),
        }
      : {
          text:
            phase === 'ready'
              ? t('play.pianoTiles.ready', { goal: rules.goal })
              : t('play.pianoTiles.playing'),
          tone: 'neutral' as const,
        };

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{ label: t('play.pianoTiles.best'), neutral: true, score: run.best }}
        you={{ label: t('play.pianoTiles.score'), score }}
      />
      <ArcadeCanvas
        canvasRef={canvas.canvasRef}
        fieldHeight={FIELD_HEIGHT}
        fieldWidth={FIELD_WIDTH}
        label={t('play.pianoTiles.fieldLabel')}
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

PianoTiles.displayName = 'PianoTiles';

export default PianoTiles;
