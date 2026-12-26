'use client';

import classNames from 'classnames';
import { type CSSProperties, useCallback, useEffect, useState } from 'react';

import type { GameProps } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import BoardControls from '@/components/molecules/board-controls/board-controls';
import { useT } from '@/libraries/contexts/i18n-context';
import { useLater } from '@/libraries/hooks/browser/use-later';
import { useBoardPosition } from '@/libraries/hooks/game/use-board-position';
import { useSideNames } from '@/libraries/hooks/game/use-side-names';
import { useTurnCue } from '@/libraries/hooks/game/use-turn-cue';
import { useOnlineTurns } from '@/libraries/hooks/online/use-online-turns';
import { opponentOf, outcomeFor } from '@/libraries/utilities/game/two-player';
import layout from '@/styles/layout.module.scss';

import {
  type Board,
  chooseColumn,
  COLS,
  type ColumnMove,
  drop,
  emptyBoard,
  findWin,
  isDraw,
  landingRow,
  parseColumnMove,
  type Player,
  ROWS,
} from './four-in-a-row.logic';
import styles from './four-in-a-row.module.scss';

interface Position {
  board: Board;
  last: null | number;
  turn: Player;
}

function FourInARow({ difficulty, mode, onFinish, online, players, progress }: GameProps) {
  const { t } = useT();
  const later = useLater();

  // Two people on one device, or each on their own device: either way there is no computer player.
  const { isOnline, localPlayer, sendMove } = useOnlineTurns({
    online,
    onRemoteMove: handleRemoteMove,
    parseMove: parseColumnMove,
  });

  const local = mode === 'local' || isOnline;

  const {
    controls,
    hasHelp,
    isReviewing,
    play: playPosition,
    position: { board, last, turn },
    setPosition,
  } = useBoardPosition<Position>({
    createStart: () => ({ board: emptyBoard(), last: null, turn: 1 }),
    isOver: (position) => findWin(position.board) !== null || isDraw(position.board),
    progress,
    suggest: ({ board: shownBoard, turn: player }) => {
      const column = chooseColumn(shownBoard, player, 'hard');

      return {
        board: drop(shownBoard, column, player),
        last: landingRow(shownBoard, column) * COLS + column,
        turn: opponentOf(player),
      };
    },
  });

  const [hoverCol, setHoverCol] = useState<null | number>(null);

  const win = findWin(board);
  const draw = isDraw(board);
  const over = Boolean(win) || draw;

  const positionAfter = useCallback(
    (col: number, player: Player): null | Position => {
      const row = landingRow(board, col);

      return row < 0
        ? null
        : { board: drop(board, col, player), last: row * COLS + col, turn: opponentOf(player) };
    },
    [board]
  );

  /** A move another person made on their device. */
  function handleRemoteMove(move: ColumnMove, player: Player) {
    if (over || turn !== player) return;
    const next = positionAfter(move.column, player);
    if (next) setPosition(next);
  }

  const dropDisc = (column: number) => {
    const next = positionAfter(column, turn);
    if (!next) return;
    playPosition(next);
    if (isOnline) sendMove({ column });
  };

  useEffect(() => {
    if (local || turn !== 2 || over) return;

    return later(() => {
      const next = positionAfter(chooseColumn(board, 2, difficulty), 2);
      if (next) setPosition(next);
    }, 550);
  }, [board, turn, over, local, difficulty, later, positionAfter, setPosition]);

  useEffect(() => {
    if (!over) return;

    return later(() => {
      onFinish({ isAssisted: hasHelp, outcome: outcomeFor(win?.player ?? null, localPlayer) });
    }, 1100);
  }, [over, win, hasHelp, onFinish, later, localPlayer]);

  const names = useSideNames({ isAgainstCpu: !local, players });

  const humanTurn =
    !over && !isReviewing && (isOnline ? turn === localPlayer : local || turn === 1);

  useTurnCue(isOnline && humanTurn);

  const status = (() => {
    if (win)
      return {
        text:
          win.player === localPlayer && (!local || isOnline)
            ? t('play.fourInARow.wonYou')
            : t('play.fourInARow.won', { name: names[win.player] }),
        tone: win.player === localPlayer ? ('you' as const) : ('cpu' as const),
      };
    if (draw) return { text: t('play.fourInARow.draw'), tone: 'neutral' as const };
    if (!local && turn === 2)
      return { text: t('play.fourInARow.cpuThinking'), tone: 'cpu' as const };

    return {
      text: t('play.fourInARow.turn', { name: names[turn] }),
      tone: turn === localPlayer ? ('you' as const) : ('cpu' as const),
    };
  })();

  const winningCells = new Set(win?.line ?? []);

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{
          active: !over && turn === 2,
          label: names[2],
          score: board.filter((disc) => disc === 2).length,
        }}
        middle={t('play.fourInARow.discsPlaced')}
        you={{
          active: !over && turn === 1,
          label: names[1],
          score: board.filter((disc) => disc === 1).length,
        }}
      />

      <div aria-label={t('play.fourInARow.boardLabel')} className={styles.frame} role="group">
        {Array.from({ length: COLS }, (_, col) => {
          const full = landingRow(board, col) < 0;

          return (
            <button
              aria-label={t('play.fourInARow.dropLabel', { col: col + 1 })}
              className={styles.column}
              disabled={!humanTurn || full}
              key={col}
              onBlur={() => setHoverCol(null)}
              onClick={() => dropDisc(col)}
              onFocus={() => setHoverCol(col)}
              onPointerEnter={() => setHoverCol(col)}
              onPointerLeave={() => setHoverCol(null)}
              type="button"
            >
              <span
                aria-hidden="true"
                className={classNames(
                  styles.ghost,
                  humanTurn && hoverCol === col && !full && styles.ghostOn,
                  turn === 2 && styles.second
                )}
              />

              {Array.from({ length: ROWS }, (_, row) => {
                const index = row * COLS + col;
                const disc = board[index];

                return (
                  <span className={styles.slot} key={row}>
                    {disc !== 0 && (
                      <span
                        className={classNames(
                          styles.disc,
                          disc === 1 ? styles.first : styles.second,
                          index === last && styles.falling,
                          winningCells.has(index) && styles.winning
                        )}
                        style={{ '--fall': row + 1 } as CSSProperties}
                      />
                    )}
                  </span>
                );
              })}
            </button>
          );
        })}
      </div>

      <BoardControls {...controls} isTakingBackAllowed={!isOnline} />

      <StatusLine tone={status.tone}>{status.text}</StatusLine>
    </div>
  );
}

FourInARow.displayName = 'FourInARow';

export default FourInARow;
