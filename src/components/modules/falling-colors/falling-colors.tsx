'use client';

import { useEffect, useRef, useState } from 'react';

import type { LevelGameProps } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import ArcadeCanvas from '@/components/molecules/arcade-canvas/arcade-canvas';
import Button from '@/components/molecules/button/button';
import { useT } from '@/libraries/contexts/i18n-context';
import { useReducedMotion } from '@/libraries/hooks/browser/use-reduced-motion';
import { useWindowKey } from '@/libraries/hooks/browser/use-window-key';
import { useArcadeRun } from '@/libraries/hooks/game/use-arcade-run';
import { useCanvasDrawing } from '@/libraries/hooks/game/use-canvas-drawing';
import { useGameLoop } from '@/libraries/hooks/game/use-game-loop';
import { readCssColors } from '@/libraries/utilities/browser/canvas';
import { freshSeed } from '@/libraries/utilities/game/seeded-random';
import layout from '@/styles/layout.module.scss';

import {
  advance,
  type BlockColour,
  cellsOfPair,
  COLUMNS,
  hardDrop,
  movePair,
  newPlay,
  type Play,
  rotatePair,
  ROWS,
  RULES,
} from './falling-colors.logic';

const CANVAS_SCALE = 3;
const CELL_SIZE = 36;
const BOARD_WIDTH = COLUMNS * CELL_SIZE;
const BOARD_HEIGHT = ROWS * CELL_SIZE;
const SIDE_PANEL_WIDTH = 72;

/** Space around the board, so that the rounded corners of the canvas do not cut off blocks. */
const FIELD_PADDING = 10;
const FIELD_WIDTH = BOARD_WIDTH + SIDE_PANEL_WIDTH + FIELD_PADDING * 2;
const FIELD_HEIGHT = BOARD_HEIGHT + FIELD_PADDING * 2;
const BLOCK_INSET = 2;
const SWIPE_DISTANCE = 18;
const FLASHES_PER_SECOND = 14;

const MOVE_KEYS: Record<string, -1 | 1> = {
  a: -1,
  A: -1,
  ArrowLeft: -1,
  ArrowRight: 1,
  d: 1,
  D: 1,
};

const TURN_KEYS = ['ArrowUp', 'w', 'W', 'x', 'X'];
const SOFT_DROP_KEYS = ['ArrowDown', 's', 'S'];
const HARD_DROP_KEYS = [' '];

const COLORS = {
  blue: ['--cobalt-500', '#3556ff'],
  board: ['--color-surface-sunken', '#181536'],
  glyph: ['--color-surface', '#0e0c24'],
  green: ['--mint-500', '#21c08b'],
  grid: ['--color-surface', '#0e0c24'],
  panel: ['--color-surface', '#0e0c24'],
  purple: ['--grape-500', '#8b5cf6'],
  red: ['--crimson-500', '#e5384f'],
  yellow: ['--sun-500', '#ffc21a'],
} as const;

type Palette = ReturnType<typeof readCssColors<typeof COLORS>>;

function FallingColors({ difficulty, onFinish, seed }: LevelGameProps) {
  const { t } = useT();
  const rules = RULES[difficulty];
  const reducedMotion = useReducedMotion();
  const canvas = useCanvasDrawing(COLORS, CANVAS_SCALE);
  const [firstPlay] = useState(() => newPlay(seed ?? freshSeed(), rules));
  const play = useRef<Play>(firstPlay);
  const isSoftDropping = useRef(false);
  const swipeStart = useRef<null | { x: number; y: number }>(null);
  const clock = useRef(0);
  const [ending, setEnding] = useState<'lost' | 'won'>('lost');
  const [hud, setHud] = useState({ chain: 0, level: 1, score: 0 });

  const run = useArcadeRun({
    goal: rules.goal,
    onFinish,
    storageKey: `falling-colors:${difficulty}`,
  });

  const { phase } = run;

  /** One block: a rounded square with a symbol that tells the colours apart without their hue. */
  const drawBlock = (
    context: CanvasRenderingContext2D,
    palette: Palette,
    colour: BlockColour,
    left: number,
    top: number
  ) => {
    const size = CELL_SIZE - BLOCK_INSET * 2;
    const centerX = left + CELL_SIZE / 2;
    const centerY = top + CELL_SIZE / 2;
    context.fillStyle = palette[colour];
    context.beginPath();
    context.roundRect(left + BLOCK_INSET, top + BLOCK_INSET, size, size, 8);
    context.fill();
    context.fillStyle = palette.glyph;
    context.beginPath();
    if (colour === 'red') context.arc(centerX, centerY, 6, 0, Math.PI * 2);
    if (colour === 'blue') context.rect(centerX - 6, centerY - 6, 12, 12);

    if (colour === 'green') {
      context.moveTo(centerX, centerY - 7);
      context.lineTo(centerX + 7, centerY + 6);
      context.lineTo(centerX - 7, centerY + 6);
    }

    if (colour === 'yellow') {
      context.moveTo(centerX, centerY - 8);
      context.lineTo(centerX + 7, centerY);
      context.lineTo(centerX, centerY + 8);
      context.lineTo(centerX - 7, centerY);
    }

    if (colour === 'purple') {
      context.rect(centerX - 8, centerY - 3, 16, 6);
      context.rect(centerX - 3, centerY - 8, 6, 16);
    }

    context.closePath();
    context.fill();
  };

  const draw = () => {
    const scene = canvas.prepare();
    if (!scene) return;
    const { colors: palette, context } = scene;
    const current = play.current;

    context.fillStyle = palette.panel;
    context.fillRect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);
    context.save();
    context.translate(FIELD_PADDING, FIELD_PADDING);
    context.fillStyle = palette.board;
    context.fillRect(0, 0, BOARD_WIDTH, BOARD_HEIGHT);
    context.strokeStyle = palette.grid;
    context.lineWidth = 1;

    for (let column = 1; column < COLUMNS; column++) {
      context.beginPath();
      context.moveTo(column * CELL_SIZE, 0);
      context.lineTo(column * CELL_SIZE, BOARD_HEIGHT);
      context.stroke();
    }

    // Blocks that are about to be removed flash. Reduced motion shows them dimmed and still.
    const flashesOff = !reducedMotion && Math.floor(clock.current * FLASHES_PER_SECOND) % 2 === 0;
    const clearingKeys = new Set(current.clearing.map((cell) => `${cell.column},${cell.row}`));
    current.grid.forEach((line, row) => {
      line.forEach((colour, column) => {
        if (!colour) return;
        const isClearing = clearingKeys.has(`${column},${row}`);
        if (isClearing && flashesOff) return;
        context.globalAlpha = isClearing && reducedMotion ? 0.45 : 1;
        drawBlock(context, palette, colour, column * CELL_SIZE, row * CELL_SIZE);
        context.globalAlpha = 1;
      });
    });

    if (current.pair) {
      const [anchorCell, satelliteCell] = cellsOfPair(current.pair);
      drawBlock(
        context,
        palette,
        current.pair.anchor,
        anchorCell.column * CELL_SIZE,
        anchorCell.row * CELL_SIZE
      );

      if (satelliteCell.row >= 0) {
        drawBlock(
          context,
          palette,
          current.pair.satellite,
          satelliteCell.column * CELL_SIZE,
          satelliteCell.row * CELL_SIZE
        );
      }
    }

    // The next pair waits in the side panel.
    const previewLeft = BOARD_WIDTH + (SIDE_PANEL_WIDTH - CELL_SIZE) / 2;
    drawBlock(context, palette, current.next[1], previewLeft, CELL_SIZE);
    drawBlock(context, palette, current.next[0], previewLeft, CELL_SIZE * 2);
    context.restore();
  };

  useEffect(() => {
    draw();
  });

  const move = (direction: -1 | 1) => {
    if (phase === 'running') play.current = movePair(play.current, direction);
  };

  const turn = () => {
    if (phase === 'running') play.current = rotatePair(play.current);
  };

  const drop = () => {
    if (phase === 'running') play.current = hardDrop(play.current, rules);
  };

  useWindowKey(
    'keydown',
    (event) => {
      const direction = MOVE_KEYS[event.key];

      if (direction !== undefined) {
        event.preventDefault();
        move(direction);
      } else if (TURN_KEYS.includes(event.key)) {
        event.preventDefault();
        if (!event.repeat) turn();
      } else if (SOFT_DROP_KEYS.includes(event.key)) {
        event.preventDefault();
        isSoftDropping.current = true;
      } else if (HARD_DROP_KEYS.includes(event.key)) {
        event.preventDefault();
        if (!event.repeat) drop();
      }
    },
    { enabled: phase === 'running' }
  );
  useWindowKey(
    'keyup',
    (event) => {
      if (SOFT_DROP_KEYS.includes(event.key)) isSoftDropping.current = false;
    },
    { enabled: phase === 'running' }
  );

  /** A tap turns the pair, a sideways swipe moves it a column and a swipe down drops it. */
  const finishGesture = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const start = swipeStart.current;
    swipeStart.current = null;
    if (!start || phase !== 'running') return;
    const horizontal = event.clientX - start.x;
    const vertical = event.clientY - start.y;
    if (Math.abs(horizontal) < SWIPE_DISTANCE && Math.abs(vertical) < SWIPE_DISTANCE) turn();
    else if (Math.abs(horizontal) > Math.abs(vertical)) move(horizontal > 0 ? 1 : -1);
    else if (vertical > 0) drop();
  };

  useGameLoop((deltaMs) => {
    const seconds = deltaMs / 1000;
    clock.current += seconds;
    play.current = advance(play.current, seconds, rules, isSoftDropping.current);
    const { chain, level, score, status } = play.current;
    if (score !== hud.score || level !== hud.level || chain !== hud.chain)
      setHud({ chain, level, score });
    draw();

    if (status !== 'playing') {
      const won = status === 'won';
      setEnding(won ? 'won' : 'lost');
      run.finish(
        score,
        (best) =>
          t(won ? 'play.fallingColors.summaryWon' : 'play.fallingColors.summaryLost', {
            best,
            score,
          }),
        won ? 'win' : 'lose'
      );
    }
  }, phase === 'running');

  const status =
    phase === 'over'
      ? ending === 'won'
        ? { text: t('play.fallingColors.won', { score: hud.score }), tone: 'you' as const }
        : { text: t('play.fallingColors.lost', { score: hud.score }), tone: 'cpu' as const }
      : {
          text:
            phase === 'ready'
              ? t('play.fallingColors.ready', { goal: rules.goal })
              : hud.chain > 1
                ? t('play.fallingColors.chain', { chain: hud.chain })
                : t('play.fallingColors.playing'),
          tone: 'neutral' as const,
        };

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{ label: t('play.fallingColors.best'), neutral: true, score: run.best }}
        middle={t('play.fallingColors.level', { level: hud.level })}
        you={{ label: t('play.fallingColors.score'), score: hud.score }}
      />

      <ArcadeCanvas
        canvasRef={canvas.canvasRef}
        controls={
          phase === 'running' ? (
            <>
              <Button icon="back" onClick={() => move(-1)} size="sm" variant="secondary">
                {t('play.fallingColors.left')}
              </Button>

              <Button onClick={turn} size="sm" variant="primary">
                {t('play.fallingColors.turn')}
              </Button>

              <Button icon="next" iconAfter onClick={() => move(1)} size="sm" variant="secondary">
                {t('play.fallingColors.right')}
              </Button>

              <Button onClick={drop} size="sm" variant="secondary">
                {t('play.fallingColors.drop')}
              </Button>
            </>
          ) : undefined
        }
        fieldHeight={FIELD_HEIGHT}
        fieldWidth={FIELD_WIDTH}
        label={t('play.fallingColors.fieldLabel')}
        onPause={run.pause}
        onPointerCancel={() => {
          swipeStart.current = null;
        }}
        onPointerDown={(event) => {
          swipeStart.current = { x: event.clientX, y: event.clientY };
        }}
        onPointerUp={finishGesture}
        onResume={run.resume}
        onStart={run.start}
        phase={phase}
        scale={CANVAS_SCALE}
      />

      <StatusLine tone={status.tone}>{status.text}</StatusLine>
    </div>
  );
}

FallingColors.displayName = 'FallingColors';

export default FallingColors;
