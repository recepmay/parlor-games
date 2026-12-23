'use client';

import classNames from 'classnames';
import { useMemo, useState } from 'react';

import type { GameProps, GameResult } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import { useT } from '@/libraries/contexts/i18n-context';
import { useCpuTurn } from '@/libraries/hooks/use-cpu-turn';
import { useMatchResult } from '@/libraries/hooks/use-match-result';
import { useOnlineTurns } from '@/libraries/hooks/use-online-turns';
import { useSideNames } from '@/libraries/hooks/use-side-names';
import { useTurnCue } from '@/libraries/hooks/use-turn-cue';
import { useWindowKey } from '@/libraries/hooks/use-window-key';
import { parsePointMove, type PointMove } from '@/libraries/utilities/online-moves';
import { opponentOf, outcomeFor, type Player } from '@/libraries/utilities/two-player';
import layout from '@/styles/layout.module.scss';

import {
  BOTTOM_GOAL_ROW,
  chooseCpuKick,
  type DirectionName,
  GOAL_FIRST_COLUMN,
  GOAL_LAST_COLUMN,
  LAST_COLUMN,
  LAST_ROW,
  legalDestinations,
  moveBall,
  movesBy,
  newGame,
  type Point,
  pointKey,
  TOP_GOAL_ROW,
} from './paper-soccer.logic';
import styles from './paper-soccer.module.scss';

/** The drawing is a little larger than the pitch, to make room for the goals and a margin. */
const MARGIN = 0.75;
const VIEW_WIDTH = LAST_COLUMN + MARGIN * 2;
const VIEW_HEIGHT = LAST_ROW + 2 + MARGIN * 2;
const VIEW_LEFT = -MARGIN;
const VIEW_TOP = TOP_GOAL_ROW - MARGIN;

const percentAcross = (column: number) => ((column - VIEW_LEFT) / VIEW_WIDTH) * 100;
const percentDown = (row: number) => ((row - VIEW_TOP) / VIEW_HEIGHT) * 100;

const KEY_DIRECTIONS: Record<string, DirectionName> = {
  arrowdown: 'down',
  arrowleft: 'left',
  arrowright: 'right',
  arrowup: 'up',
  c: 'downRight',
  e: 'upRight',
  q: 'upLeft',
  z: 'downLeft',
};

const DIRECTION_STEPS: Record<DirectionName, Point> = {
  down: { column: 0, row: 1 },
  downLeft: { column: -1, row: 1 },
  downRight: { column: 1, row: 1 },
  left: { column: -1, row: 0 },
  right: { column: 1, row: 0 },
  up: { column: 0, row: -1 },
  upLeft: { column: -1, row: -1 },
  upRight: { column: 1, row: -1 },
};

const parseKick = (payload: unknown) =>
  parsePointMove(payload, {
    firstColumn: 0,
    firstRow: TOP_GOAL_ROW,
    lastColumn: LAST_COLUMN,
    lastRow: BOTTOM_GOAL_ROW,
  });

function PaperSoccer({ difficulty, mode, onFinish, online, players }: GameProps) {
  const { t } = useT();
  const [game, setGame] = useState(newGame);
  const [refusal, setRefusal] = useState<boolean>(false);
  const { isOnline, localPlayer, sendMove } = useOnlineTurns({
    online,
    onRemoteMove: handleRemoteMove,
    parseMove: parseKick,
  });
  const isAgainstCpu = mode === 'cpu';
  const names = useSideNames({ isAgainstCpu, isOnline, players });
  const isMyTurn = (!isOnline && !isAgainstCpu) || game.turn === localPlayer;
  const playing = game.status === 'playing';
  useTurnCue(isOnline && playing && isMyTurn);
  const destinations = useMemo(() => (isMyTurn ? legalDestinations(game) : []), [game, isMyTurn]);

  /** A kick another person made on their device. */
  function handleRemoteMove(move: PointMove, player: Player) {
    if (game.turn !== player) return;
    const moved = moveBall(game, move);
    if (moved.ok) setGame(moved.state);
  }

  useCpuTurn({
    isCpuTurn: isAgainstCpu && game.status === 'playing' && game.turn === 2,
    onTurn: playCpuTurn,
    position: game,
  });

  function playCpuTurn() {
    const destination = chooseCpuKick(game, difficulty);
    const moved = destination && moveBall(game, destination);
    if (moved?.ok) setGame(moved.state);
  }

  const result = useMemo<GameResult | null>(() => {
    if (game.status === 'playing') return null;
    return {
      outcome: outcomeFor(game.winner, localPlayer),
      summary: t(
        game.endReason === 'goal'
          ? 'play.paperSoccer.goalSummary'
          : 'play.paperSoccer.stuckSummary',
        {
          moves: game.history.length,
        }
      ),
    };
  }, [game, t, localPlayer]);
  useMatchResult(result, onFinish);

  const kick = (destination: Point) => {
    if (!isMyTurn) return;
    const moved = moveBall(game, destination);
    if (!moved.ok) {
      setRefusal(true);
      return;
    }
    setRefusal(false);
    setGame(moved.state);
    if (isOnline) sendMove({ column: destination.column, row: destination.row });
  };

  useWindowKey(
    'keydown',
    (event) => {
      const direction = KEY_DIRECTIONS[event.key.toLowerCase()];
      if (!direction) return;
      event.preventDefault();
      const step = DIRECTION_STEPS[direction];
      kick({ column: game.ball.column + step.column, row: game.ball.row + step.row });
    },
    { enabled: playing }
  );

  const lastMove = game.history.at(-1);
  const status = (() => {
    const tone = game.turn === 1 ? ('you' as const) : ('cpu' as const);
    if (game.status === 'won' && game.winner) {
      const key = game.endReason === 'goal' ? 'play.paperSoccer.goal' : 'play.paperSoccer.stuck';
      return {
        text: t(key, { name: names[game.winner], other: names[opponentOf(game.winner)] }),
        tone: game.winner === 1 ? ('you' as const) : ('cpu' as const),
      };
    }
    if (refusal) return { text: t('play.paperSoccer.refused'), tone: 'danger' as const };
    if (lastMove && lastMove.player === game.turn) {
      return { text: t('play.paperSoccer.bounce', { name: names[game.turn] }), tone };
    }
    return { text: t('play.paperSoccer.turn', { name: names[game.turn] }), tone };
  })();

  const destinationLabel = (point: Point) => {
    const toGoal = point.row === TOP_GOAL_ROW || point.row === BOTTOM_GOAL_ROW;
    const place = toGoal
      ? t('play.paperSoccer.intoGoal')
      : t('play.paperSoccer.toPoint', { column: point.column + 1, row: point.row + 1 });
    return t('play.paperSoccer.kickTo', { place });
  };

  const goalLine = (row: number) => (
    <rect
      className={styles.goal}
      height={1}
      width={GOAL_LAST_COLUMN - GOAL_FIRST_COLUMN}
      x={GOAL_FIRST_COLUMN}
      y={row === TOP_GOAL_ROW ? TOP_GOAL_ROW : LAST_ROW}
    />
  );

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{ active: playing && game.turn === 2, label: names[2], score: movesBy(game, 2) }}
        middle={t('play.paperSoccer.kicks')}
        you={{ active: playing && game.turn === 1, label: names[1], score: movesBy(game, 1) }}
      />

      <div className={styles.field}>
        <svg
          aria-label={t('play.paperSoccer.pitchLabel', { moves: game.history.length })}
          className={styles.drawing}
          role="img"
          viewBox={`${VIEW_LEFT} ${VIEW_TOP} ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
        >
          <rect className={styles.grass} height={LAST_ROW} width={LAST_COLUMN} x={0} y={0} />
          {goalLine(TOP_GOAL_ROW)}
          {goalLine(BOTTOM_GOAL_ROW)}
          <path
            className={styles.pitchLines}
            d={`M ${GOAL_FIRST_COLUMN} 0 H 0 V ${LAST_ROW} H ${GOAL_FIRST_COLUMN} M ${GOAL_LAST_COLUMN} 0 H ${LAST_COLUMN} V ${LAST_ROW} H ${GOAL_LAST_COLUMN} M ${GOAL_FIRST_COLUMN} ${TOP_GOAL_ROW} V 0 M ${GOAL_LAST_COLUMN} ${TOP_GOAL_ROW} V 0 M ${GOAL_FIRST_COLUMN} ${TOP_GOAL_ROW} H ${GOAL_LAST_COLUMN} M ${GOAL_FIRST_COLUMN} ${LAST_ROW} V ${BOTTOM_GOAL_ROW} M ${GOAL_LAST_COLUMN} ${LAST_ROW} V ${BOTTOM_GOAL_ROW} M ${GOAL_FIRST_COLUMN} ${BOTTOM_GOAL_ROW} H ${GOAL_LAST_COLUMN}`}
          />
          {Array.from({ length: LAST_ROW + 1 }, (_, row) =>
            Array.from({ length: LAST_COLUMN + 1 }, (_, column) => (
              <circle
                className={styles.dot}
                cx={column}
                cy={row}
                key={`${column},${row}`}
                r={0.06}
              />
            ))
          )}
          {game.history.map((move, index) => (
            <line
              className={classNames(
                move.player === 1 ? styles.firstLine : styles.secondLine,
                index === game.history.length - 1 && styles.latest
              )}
              key={`${pointKey(move.from)}-${pointKey(move.to)}`}
              x1={move.from.column}
              x2={move.to.column}
              y1={move.from.row}
              y2={move.to.row}
            />
          ))}
          <circle className={styles.ball} cx={game.ball.column} cy={game.ball.row} r={0.3} />
        </svg>

        {playing &&
          destinations.map((point) => (
            <button
              aria-label={destinationLabel(point)}
              className={styles.destination}
              key={pointKey(point)}
              onClick={() => kick(point)}
              style={{ left: `${percentAcross(point.column)}%`, top: `${percentDown(point.row)}%` }}
              type="button"
            />
          ))}
      </div>

      <p className={layout.hint}>{t('play.paperSoccer.keysHint')}</p>
      <StatusLine tone={status.tone}>{status.text}</StatusLine>
    </div>
  );
}

PaperSoccer.displayName = 'PaperSoccer';

export default PaperSoccer;
