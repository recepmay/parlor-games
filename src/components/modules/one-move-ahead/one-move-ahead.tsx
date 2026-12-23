'use client';

import classNames from 'classnames';
import { type CSSProperties, useEffect, useMemo, useState } from 'react';

import type { GameProps, GameResult } from '@/types/game';

import GameSettings from '@/components/atoms/game-settings/game-settings';
import ScoreBoard from '@/components/atoms/score-board/score-board';
import SegmentedControl from '@/components/atoms/segmented-control/segmented-control';
import StatusLine from '@/components/atoms/status-line/status-line';
import { useT } from '@/libraries/contexts/i18n-context';
import { useLater } from '@/libraries/hooks/use-later';
import { useMatchResult } from '@/libraries/hooks/use-match-result';
import { outcomeOf, type Player } from '@/libraries/utilities/two-player';
import layout from '@/styles/layout.module.scss';

import {
  BOARD_CELLS,
  type BoardSize,
  chooseMove,
  createGame,
  indexOfCell,
  legalMoves,
  move,
  type TrapState,
} from './one-move-ahead.logic';
import styles from './one-move-ahead.module.scss';

const SIZES: readonly BoardSize[] = ['small', 'medium', 'large'];
const COMPUTER_DELAY_MILLISECONDS = 500;

function OneMoveAhead({ difficulty, mode, onFinish }: GameProps) {
  const { t } = useT();
  const later = useLater();
  const isLocal = mode === 'local';
  const [boardSize, setBoardSize] = useState<BoardSize>('small');
  const [game, setGame] = useState<TrapState>(() => createGame('small'));
  const names: Record<Player, string> = {
    1: isLocal ? t('common.player1') : t('common.you'),
    2: isLocal ? t('common.player2') : t('common.cpu'),
  };
  const isPlaying = game.status === 'playing';
  const isHumanTurn = isPlaying && (isLocal || game.current === 1);
  const targets = useMemo(
    () => (isHumanTurn ? legalMoves(game, game.current) : []),
    [game, isHumanTurn]
  );

  // The computer thinks for a moment, so that its move can be followed.
  useEffect(() => {
    if (isLocal || !isPlaying || game.current !== 2) return;
    return later(() => {
      const choice = chooseMove(game, difficulty, Math.random);
      if (choice) setGame(move(game, choice));
    }, COMPUTER_DELAY_MILLISECONDS);
  }, [difficulty, game, isLocal, isPlaying, later]);

  const result = useMemo<GameResult | null>(() => {
    if (game.status !== 'finished') return null;
    return {
      headline:
        isLocal && game.winner
          ? t('play.oneMoveAhead.winnerHeadline', {
              name: game.winner === 1 ? t('common.player1') : t('common.player2'),
            })
          : undefined,
      outcome: outcomeOf(game.winner),
      summary: t('play.oneMoveAhead.summary', { moves: game.moves }),
    };
  }, [game, isLocal, t]);
  useMatchResult(result, onFinish);

  const changeSize = (size: BoardSize) => {
    setBoardSize(size);
    setGame(createGame(size));
  };

  const describeCell = (column: number, row: number) => {
    const index = indexOfCell(game.size, { column, row });
    const tokenOf = ([1, 2] as const).find(
      (player) => game.positions[player].column === column && game.positions[player].row === row
    );
    const state = tokenOf
      ? t('play.oneMoveAhead.cellToken', { name: names[tokenOf], number: tokenOf })
      : game.blocked[index]
        ? t('play.oneMoveAhead.cellUsed')
        : targets.some((cell) => cell.column === column && cell.row === row)
          ? t('play.oneMoveAhead.cellMove')
          : t('play.oneMoveAhead.cellFree');
    return t('play.oneMoveAhead.cellLabel', { column: column + 1, row: row + 1, state });
  };

  const status = (() => {
    if (game.status === 'finished' && game.winner) {
      return {
        text: t('play.oneMoveAhead.trapped', {
          name: names[game.winner === 1 ? 2 : 1],
          winner: names[game.winner],
        }),
        tone: game.winner === 1 ? ('you' as const) : ('cpu' as const),
      };
    }
    return {
      text: isHumanTurn
        ? t('play.oneMoveAhead.yourTurn', { name: names[game.current] })
        : t('play.oneMoveAhead.thinking', { name: names[game.current] }),
      tone: game.current === 1 ? ('you' as const) : ('cpu' as const),
    };
  })();

  return (
    <div className={layout.stack}>
      <GameSettings>
        <SegmentedControl
          label={t('play.oneMoveAhead.sizeLabel')}
          onChange={changeSize}
          options={SIZES.map((size) => ({
            label: t('play.oneMoveAhead.sizeOption', { cells: BOARD_CELLS[size] }),
            value: size,
          }))}
          value={boardSize}
        />
      </GameSettings>
      <ScoreBoard
        cpu={{
          active: isPlaying && game.current === 2,
          label: names[2],
          neutral: true,
          score: legalMoves(game, 2).length,
        }}
        middle={t('play.oneMoveAhead.movesMade', { moves: game.moves })}
        you={{
          active: isPlaying && game.current === 1,
          label: names[1],
          score: legalMoves(game, 1).length,
        }}
      />
      <p className={layout.hint}>{t('play.oneMoveAhead.scoreHint')}</p>

      <div
        aria-label={t('play.oneMoveAhead.boardLabel')}
        className={styles.board}
        role="group"
        style={{ '--board-cells': game.size } as CSSProperties}
      >
        {Array.from({ length: game.size * game.size }, (_, index) => {
          const column = index % game.size;
          const row = Math.floor(index / game.size);
          const tokenOf = ([1, 2] as const).find(
            (player) =>
              game.positions[player].column === column && game.positions[player].row === row
          );
          const isTarget = targets.some((cell) => cell.column === column && cell.row === row);
          return (
            <button
              aria-label={describeCell(column, row)}
              className={classNames(
                styles.cell,
                game.blocked[index] && styles.used,
                isTarget && styles.target,
                tokenOf === 1 && styles.firstToken,
                tokenOf === 2 && styles.secondToken
              )}
              disabled={!isTarget}
              key={index}
              onClick={() => setGame((current) => move(current, { column, row }))}
              type="button"
            >
              {tokenOf ? tokenOf : null}
            </button>
          );
        })}
      </div>

      <StatusLine tone={status.tone}>{status.text}</StatusLine>
    </div>
  );
}

OneMoveAhead.displayName = 'OneMoveAhead';

export default OneMoveAhead;
