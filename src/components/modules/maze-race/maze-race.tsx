'use client';

import classNames from 'classnames';
import { useEffect, useRef, useState } from 'react';

import type { GameProps } from '@/types/game';

import Icon from '@/components/atoms/icon/icon';
import ScoreBoard from '@/components/atoms/score-board/score-board';
import SegmentedControl from '@/components/atoms/segmented-control/segmented-control';
import SettingsSlot from '@/components/atoms/settings-slot/settings-slot';
import StatusLine from '@/components/atoms/status-line/status-line';
import ArcadeCanvas from '@/components/molecules/arcade-canvas/arcade-canvas';
import Button from '@/components/molecules/button/button';
import { useT } from '@/libraries/contexts/i18n-context';
import { useWindowKey } from '@/libraries/hooks/browser/use-window-key';
import { useArcadeRun } from '@/libraries/hooks/game/use-arcade-run';
import { useCanvasDrawing } from '@/libraries/hooks/game/use-canvas-drawing';
import { useGameLoop } from '@/libraries/hooks/game/use-game-loop';
import { useSideNames } from '@/libraries/hooks/game/use-side-names';
import { type Direction, isOpen } from '@/libraries/utilities/game/maze';
import { type Player } from '@/libraries/utilities/game/two-player';
import layout from '@/styles/layout.module.scss';

import {
  advanceClock,
  createRace,
  MAZE_CELLS,
  type MazeSize,
  type RaceState,
  stepPlayer,
} from './maze-race.logic';
import styles from './maze-race.module.scss';

const CELL_SIZE = 24;
const CANVAS_SCALE = 2;
const WALL_WIDTH = 3;
const PLAYER_RADIUS = 7;

/** How often a held pad button moves the player on. */
const HOLD_REPEAT_MS = 140;

const COLORS = {
  background: ['--color-surface-sunken', '#181536'],
  finish: ['--color-success', '#2bd98a'],
  first: ['--color-you', '#3556ff'],
  outline: ['--ink-950', '#f4f2ff'],
  second: ['--color-cpu', '#e0224f'],
  wall: ['--ink-500', '#9a93c8'],
} as const;

type Palette = Record<keyof typeof COLORS, string>;

const KEYS: Record<string, { direction: Direction; player: Player }> = {
  a: { direction: 'west', player: 1 },
  arrowdown: { direction: 'south', player: 2 },
  arrowleft: { direction: 'west', player: 2 },
  arrowright: { direction: 'east', player: 2 },
  arrowup: { direction: 'north', player: 2 },
  d: { direction: 'east', player: 1 },
  s: { direction: 'south', player: 1 },
  w: { direction: 'north', player: 1 },
};

const PAD_DIRECTIONS: readonly { direction: Direction; icon: 'back' | 'down' | 'next' | 'up' }[] = [
  { direction: 'north', icon: 'up' },
  { direction: 'west', icon: 'back' },
  { direction: 'south', icon: 'down' },
  { direction: 'east', icon: 'next' },
];

const cellCentre = (race: RaceState, cell: number) => ({
  horizontal: ((cell % race.maze.columns) + 0.5) * CELL_SIZE,
  vertical: (Math.floor(cell / race.maze.columns) + 0.5) * CELL_SIZE,
});

function drawRace(context: CanvasRenderingContext2D, race: RaceState, colors: Palette) {
  const { maze } = race;
  const width = maze.columns * CELL_SIZE;
  const height = maze.rows * CELL_SIZE;
  context.fillStyle = colors.background;
  context.fillRect(0, 0, width, height);

  const finishCentre = cellCentre(race, race.finishCell);
  context.fillStyle = colors.finish;
  context.globalAlpha = 0.35;
  context.fillRect(
    finishCentre.horizontal - CELL_SIZE / 2,
    finishCentre.vertical - CELL_SIZE / 2,
    CELL_SIZE,
    CELL_SIZE
  );
  context.globalAlpha = 1;

  context.strokeStyle = colors.wall;
  context.lineWidth = WALL_WIDTH;
  context.lineCap = 'round';
  context.beginPath();

  for (let cell = 0; cell < maze.columns * maze.rows; cell++) {
    const left = (cell % maze.columns) * CELL_SIZE;
    const top = Math.floor(cell / maze.columns) * CELL_SIZE;

    if (!isOpen(maze, cell, 'north')) {
      context.moveTo(left, top);
      context.lineTo(left + CELL_SIZE, top);
    }

    if (!isOpen(maze, cell, 'west')) {
      context.moveTo(left, top);
      context.lineTo(left, top + CELL_SIZE);
    }

    if (!isOpen(maze, cell, 'east') && (cell % maze.columns) + 1 === maze.columns) {
      context.moveTo(left + CELL_SIZE, top);
      context.lineTo(left + CELL_SIZE, top + CELL_SIZE);
    }

    if (!isOpen(maze, cell, 'south') && Math.floor(cell / maze.columns) + 1 === maze.rows) {
      context.moveTo(left, top + CELL_SIZE);
      context.lineTo(left + CELL_SIZE, top + CELL_SIZE);
    }
  }

  context.stroke();

  context.strokeStyle = colors.finish;
  context.lineWidth = 2;
  context.beginPath();
  context.arc(finishCentre.horizontal, finishCentre.vertical, PLAYER_RADIUS + 3, 0, Math.PI * 2);
  context.stroke();

  for (const player of [1, 2] as const) {
    const centre = cellCentre(race, race.positions[player]);
    // The two players are drawn a little apart when they share a cell, so that both can be seen.
    const shared = race.positions[1] === race.positions[2];
    const offset = shared ? (player === 1 ? -4 : 4) : 0;
    context.fillStyle = player === 1 ? colors.first : colors.second;
    context.strokeStyle = colors.outline;
    context.lineWidth = 2;
    context.beginPath();
    context.arc(centre.horizontal + offset, centre.vertical, PLAYER_RADIUS, 0, Math.PI * 2);
    context.fill();
    context.stroke();
  }
}

const formatSeconds = (milliseconds: number) => (milliseconds / 1000).toFixed(1);

function MazeRace({ onFinish, players }: GameProps) {
  const { t } = useT();
  const canvas = useCanvasDrawing(COLORS, CANVAS_SCALE);
  const [size, setSize] = useState<MazeSize>('medium');
  const [firstRace] = useState(() => createRace('medium', Math.random));
  const race = useRef<RaceState>(firstRace);
  const holdTimer = useRef<null | ReturnType<typeof setInterval>>(null);
  const [seconds, setSeconds] = useState('0.0');
  const [winner, setWinner] = useState<null | Player>(null);
  const run = useArcadeRun({ goal: 0, onFinish });
  const { phase } = run;
  const names = useSideNames({ isAgainstCpu: false, players });

  const draw = () => {
    const scene = canvas.prepare();
    if (scene) drawRace(scene.context, race.current, scene.colors);
  };

  useEffect(() => {
    draw();
  });

  useEffect(
    () => () => {
      if (holdTimer.current) clearInterval(holdTimer.current);
    },
    []
  );

  const step = (player: Player, direction: Direction) => {
    if (phase !== 'running') return;
    const result = stepPlayer(race.current, player, direction);
    if (!result.ok) return;
    race.current = result.state;
    draw();

    if (result.state.status === 'finished' && result.state.winner) {
      const winning = result.state.winner;
      const time = formatSeconds(result.state.finishTimesMs[winning] ?? result.state.elapsedMs);
      setWinner(winning);
      setSeconds(time);
      run.finish(
        Number(time),
        () => t('play.mazeRace.summary', { name: names[winning], seconds: time }),
        winning === 1 ? 'win' : 'lose'
      );
    }
  };

  useWindowKey(
    'keydown',
    (event) => {
      const mapped = KEYS[event.key.toLowerCase()];
      if (!mapped) return;
      event.preventDefault();
      step(mapped.player, mapped.direction);
    },
    { enabled: phase === 'running' }
  );

  useGameLoop((deltaMs) => {
    race.current = advanceClock(race.current, deltaMs);
    setSeconds(formatSeconds(race.current.elapsedMs));
  }, phase === 'running');

  const stopHolding = () => {
    if (holdTimer.current) clearInterval(holdTimer.current);
    holdTimer.current = null;
  };

  const startHolding = (player: Player, direction: Direction) => {
    stopHolding();
    step(player, direction);
    holdTimer.current = setInterval(() => step(player, direction), HOLD_REPEAT_MS);
  };

  const chooseSize = (next: MazeSize) => {
    setSize(next);
    race.current = createRace(next, Math.random);
    setSeconds('0.0');
    draw();
  };

  const status =
    phase === 'over' && winner
      ? {
          text: t('play.mazeRace.winner', { name: names[winner], seconds }),
          tone: winner === 1 ? ('you' as const) : ('cpu' as const),
        }
      : {
          text: phase === 'ready' ? t('play.mazeRace.ready') : t('play.mazeRace.running'),
          tone: 'neutral' as const,
        };

  const directionNames: Record<Direction, string> = {
    east: t('play.mazeRace.east'),
    north: t('play.mazeRace.north'),
    south: t('play.mazeRace.south'),
    west: t('play.mazeRace.west'),
  };

  const sizeNames: Record<MazeSize, string> = {
    large: t('play.mazeRace.sizeLarge'),
    medium: t('play.mazeRace.sizeMedium'),
    small: t('play.mazeRace.sizeSmall'),
  };

  const pad = (player: Player) => (
    <div
      aria-label={t('play.mazeRace.padLabel', { name: names[player] })}
      className={classNames(styles.pad, player === 1 ? styles.padFirst : styles.padSecond)}
      role="group"
    >
      {PAD_DIRECTIONS.map((entry) => (
        <Button
          aria-label={t('play.mazeRace.padButton', {
            direction: directionNames[entry.direction],
            name: names[player],
          })}
          className={classNames(styles.padButton, styles[entry.direction])}
          disabled={phase !== 'running'}
          key={entry.direction}
          onPointerCancel={stopHolding}
          onPointerDown={() => startHolding(player, entry.direction)}
          onPointerLeave={stopHolding}
          onPointerUp={stopHolding}
          variant={player === 1 ? 'primary' : 'secondary'}
        >
          <Icon name={entry.icon} />
        </Button>
      ))}
    </div>
  );

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{ label: names[2], neutral: true, score: t('play.mazeRace.keysSecond') }}
        middle={t('play.mazeRace.seconds', { seconds })}
        you={{ label: names[1], neutral: true, score: t('play.mazeRace.keysFirst') }}
      />

      {phase === 'ready' && (
        <SettingsSlot>
          <SegmentedControl
            label={t('play.mazeRace.sizeLabel')}
            onChange={chooseSize}
            options={(Object.keys(MAZE_CELLS) as MazeSize[]).map((option) => ({
              label: t('play.mazeRace.sizeOption', {
                cells: MAZE_CELLS[option],
                size: sizeNames[option],
              }),
              value: option,
            }))}
            value={size}
          />
        </SettingsSlot>
      )}

      <div className={styles.field}>
        <ArcadeCanvas
          canvasRef={canvas.canvasRef}
          fieldHeight={MAZE_CELLS[size] * CELL_SIZE}
          fieldWidth={MAZE_CELLS[size] * CELL_SIZE}
          label={t('play.mazeRace.fieldLabel')}
          onPause={run.pause}
          onResume={run.resume}
          onStart={run.start}
          phase={phase}
          scale={CANVAS_SCALE}
        />

        {pad(1)}

        {pad(2)}
      </div>

      <StatusLine tone={status.tone}>{status.text}</StatusLine>
    </div>
  );
}

MazeRace.displayName = 'MazeRace';

export default MazeRace;
