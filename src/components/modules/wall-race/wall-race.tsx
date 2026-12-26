'use client';

import classNames from 'classnames';
import { useEffect, useMemo, useState } from 'react';

import type { GameProps } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import SegmentedControl from '@/components/atoms/segmented-control/segmented-control';
import StatusLine from '@/components/atoms/status-line/status-line';
import BoardControls from '@/components/molecules/board-controls/board-controls';
import { useT } from '@/libraries/contexts/i18n-context';
import { useLater } from '@/libraries/hooks/browser/use-later';
import { useBoardPosition } from '@/libraries/hooks/game/use-board-position';
import layout from '@/styles/layout.module.scss';

import {
  applyMove,
  BOARD_SIZE,
  canPlaceWall,
  chooseCpuMove,
  initialState,
  legalMoves,
  type Wall,
  WALL_GRID,
  winner,
} from './wall-race.logic';
import styles from './wall-race.module.scss';

type Tool = 'move' | 'wall';

const CELL = 10;
const GAP = 2;
const STRIDE = CELL + GAP;
const BOARD_UNITS = BOARD_SIZE * CELL + (BOARD_SIZE - 1) * GAP;
const CPU_THINKING_MS = 650;
const FINISH_DELAY_MS = 1100;

/** A fatter, invisible target around a wall slot so it is easy to hit with a finger. */
function wallHitArea(wall: Wall) {
  const rect = wallRect(wall);
  const margin = 3;

  return wall.direction === 'horizontal'
    ? { ...rect, height: GAP + margin * 2, y: rect.y - margin }
    : { ...rect, width: GAP + margin * 2, x: rect.x - margin };
}

function WallRace({ difficulty, onFinish, progress }: GameProps) {
  const { t } = useT();

  const {
    controls,
    hasHelp,
    isReviewing,
    play,
    position: state,
    setPosition: setState,
  } = useBoardPosition({
    createStart: initialState,
    isOver: (position) => winner(position) !== null,
    progress,
  });

  const [tool, setTool] = useState<Tool>('move');
  const [hoveredWall, setHoveredWall] = useState<null | Wall>(null);
  const later = useLater();
  const champion = winner(state);

  const youMoves = useMemo(() => legalMoves(state, 'you'), [state]);

  const placeableWalls = useMemo(() => {
    if (tool !== 'wall' || state.turn !== 'you' || state.wallsLeft.you === 0) return [];
    const candidates: Wall[] = [];

    for (let row = 0; row < WALL_GRID; row++) {
      for (let column = 0; column < WALL_GRID; column++) {
        for (const direction of ['horizontal', 'vertical'] as const) {
          const wall = { column, direction, row };
          if (canPlaceWall(state, wall)) candidates.push(wall);
        }
      }
    }

    return candidates;
  }, [state, tool]);

  useEffect(() => {
    if (champion || isReviewing || state.turn !== 'cpu') return;

    return later(() => {
      setState(applyMove(state, chooseCpuMove(state, difficulty)));
    }, CPU_THINKING_MS);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- schedule once per CPU turn
  }, [state.turn, champion, isReviewing]);

  useEffect(() => {
    if (!champion) return;
    later(() => {
      onFinish({
        isAssisted: hasHelp,
        outcome: champion === 'you' ? 'win' : 'lose',
        summary: t('play.wallRace.summary', {
          cpu: state.wallsLeft.cpu,
          you: state.wallsLeft.you,
        }),
      });
    }, FINISH_DELAY_MS);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- report the result once
  }, [champion]);

  const stepTo = (column: number, row: number) => {
    if (state.turn !== 'you' || champion || isReviewing) return;
    play(applyMove(state, { cell: { column, row }, type: 'move' }));
    setTool('move');
  };

  const placeWall = (wall: Wall) => {
    if (state.turn !== 'you' || champion || isReviewing) return;
    setHoveredWall(null);
    play(applyMove(state, { type: 'wall', wall }));
    setTool('move');
  };

  const status = (() => {
    if (champion === 'you') return { text: t('play.wallRace.youWon'), tone: 'you' as const };
    if (champion === 'cpu') return { text: t('play.wallRace.cpuWon'), tone: 'cpu' as const };
    if (state.turn === 'cpu') return { text: t('play.wallRace.cpuTurn'), tone: 'cpu' as const };

    return tool === 'wall'
      ? { text: t('play.wallRace.pickWall'), tone: 'you' as const }
      : { text: t('play.wallRace.pickMove'), tone: 'you' as const };
  })();

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{
          active: state.turn === 'cpu' && !champion,
          label: t('common.cpu'),
          score: state.wallsLeft.cpu,
        }}
        middle={t('play.wallRace.wallsLeft')}
        you={{
          active: state.turn === 'you' && !champion,
          label: t('common.you'),
          score: state.wallsLeft.you,
        }}
      />

      <svg
        aria-label={t('play.wallRace.boardLabel')}
        className={styles.board}
        role="group"
        viewBox={`0 0 ${BOARD_UNITS} ${BOARD_UNITS}`}
      >
        {Array.from({ length: BOARD_SIZE * BOARD_SIZE }, (_, index) => {
          const row = Math.floor(index / BOARD_SIZE);
          const column = index % BOARD_SIZE;

          const isMove =
            tool === 'move' &&
            state.turn === 'you' &&
            !champion &&
            youMoves.some((cell) => cell.row === row && cell.column === column);

          const sharedProps = {
            className: classNames(styles.cell, isMove && styles.cellMove),
            height: CELL,
            rx: 1.5,
            width: CELL,
            x: column * STRIDE,
            y: row * STRIDE,
          };

          return isMove ? (
            <rect
              {...sharedProps}
              aria-label={t('play.wallRace.moveTo', { column: column + 1, row: row + 1 })}
              key={index}
              onClick={() => stepTo(column, row)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  stepTo(column, row);
                }
              }}
              role="button"
              tabIndex={0}
            />
          ) : (
            <rect {...sharedProps} key={index} />
          );
        })}

        {state.walls.map((wall) => (
          <rect
            className={styles.wall}
            key={`${wall.direction}-${wall.row}-${wall.column}`}
            rx={0.8}
            {...wallRect(wall)}
          />
        ))}

        {hoveredWall && <rect className={styles.wallPreview} rx={0.8} {...wallRect(hoveredWall)} />}

        {placeableWalls.map((wall) => (
          <rect
            aria-label={t(
              wall.direction === 'horizontal'
                ? 'play.wallRace.placeHorizontal'
                : 'play.wallRace.placeVertical',
              { column: wall.column + 1, row: wall.row + 1 }
            )}
            className={styles.wallTarget}
            key={`${wall.direction}-${wall.row}-${wall.column}`}
            onBlur={() => setHoveredWall(null)}
            onClick={() => placeWall(wall)}
            onFocus={() => setHoveredWall(wall)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                placeWall(wall);
              }
            }}
            onMouseEnter={() => setHoveredWall(wall)}
            onMouseLeave={() => setHoveredWall(null)}
            role="button"
            tabIndex={0}
            {...wallHitArea(wall)}
          />
        ))}

        <circle
          className={styles.pawnCpu}
          cx={state.pawns.cpu.column * STRIDE + CELL / 2}
          cy={state.pawns.cpu.row * STRIDE + CELL / 2}
          r={3.6}
        />

        <circle
          className={styles.pawnYou}
          cx={state.pawns.you.column * STRIDE + CELL / 2}
          cy={state.pawns.you.row * STRIDE + CELL / 2}
          r={3.6}
        />
      </svg>

      <StatusLine tone={status.tone}>{status.text}</StatusLine>

      <div className={layout.actionSlot}>
        <SegmentedControl
          disabled={state.turn !== 'you' || Boolean(champion)}
          label={t('play.wallRace.action')}
          layout="inline"
          onChange={setTool}
          options={[
            { label: t('play.wallRace.move'), value: 'move' },
            {
              label: t('play.wallRace.wall', { count: state.wallsLeft.you }),
              value: 'wall',
            },
          ]}
          value={tool}
        />
      </div>

      <BoardControls {...controls} onTakenBack={() => setTool('move')} />
    </div>
  );
}

function wallRect(wall: Wall) {
  return wall.direction === 'horizontal'
    ? { height: GAP, width: CELL * 2 + GAP, x: wall.column * STRIDE, y: wall.row * STRIDE + CELL }
    : { height: CELL * 2 + GAP, width: GAP, x: wall.column * STRIDE + CELL, y: wall.row * STRIDE };
}

WallRace.displayName = 'WallRace';

export default WallRace;
