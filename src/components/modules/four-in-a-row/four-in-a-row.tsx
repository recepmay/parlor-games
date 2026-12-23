'use client';

import classNames from 'classnames';
import { type CSSProperties, useCallback, useEffect, useState } from 'react';

import type { GameProps } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import { useT } from '@/libraries/contexts/i18n-context';
import { useLater } from '@/libraries/hooks/use-later';
import { useOnlineTurns } from '@/libraries/hooks/use-online-turns';
import { useTurnCue } from '@/libraries/hooks/use-turn-cue';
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
  other,
  parseColumnMove,
  type Player,
  ROWS,
} from './four-in-a-row.logic';
import styles from './four-in-a-row.module.scss';

function FourInARow({ difficulty, mode, onFinish, online, players }: GameProps) {
  const { t } = useT();
  const later = useLater();
  // Two people on one device, or each on their own device: either way there is no computer player.
  const { isOnline, localPlayer, sendMove } = useOnlineTurns({
    online,
    onRemoteMove: handleRemoteMove,
    parseMove: parseColumnMove,
  });
  const local = mode === 'local' || isOnline;
  const [board, setBoard] = useState<Board>(emptyBoard);
  const [turn, setTurn] = useState<Player>(1);
  const [last, setLast] = useState<null | number>(null);
  const [hoverCol, setHoverCol] = useState<null | number>(null);

  const win = findWin(board);
  const draw = isDraw(board);
  const over = Boolean(win) || draw;

  const play = useCallback((col: number, player: Player) => {
    setBoard((current) => {
      const row = landingRow(current, col);
      if (row < 0) return current;
      setLast(row * COLS + col);
      return drop(current, col, player);
    });
    setTurn(other(player));
  }, []);

  /** A move another person made on their device. */
  function handleRemoteMove(move: ColumnMove, player: Player) {
    if (over || turn !== player || landingRow(board, move.column) < 0) return;
    play(move.column, player);
  }

  const dropDisc = (column: number) => {
    play(column, turn);
    if (isOnline) sendMove({ column });
  };

  useEffect(() => {
    if (local || turn !== 2 || over) return;
    return later(() => play(chooseColumn(board, 2, difficulty), 2), 550);
  }, [board, turn, over, local, difficulty, later, play]);

  useEffect(() => {
    if (!over) return;
    return later(() => {
      if (win) onFinish({ outcome: win.player === localPlayer ? 'win' : 'lose' });
      else onFinish({ outcome: 'draw' });
    }, 1100);
  }, [over, win, onFinish, later, localPlayer]);

  const names = {
    1: isOnline
      ? (players[0]?.name ?? t('common.player1'))
      : local
        ? t('common.player1')
        : t('common.you'),
    2: isOnline
      ? (players[1]?.name ?? t('common.player2'))
      : local
        ? t('common.player2')
        : t('common.cpu'),
  } as const;
  const humanTurn = !over && (isOnline ? turn === localPlayer : local || turn === 1);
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

      <StatusLine tone={status.tone}>{status.text}</StatusLine>
    </div>
  );
}

FourInARow.displayName = 'FourInARow';

export default FourInARow;
