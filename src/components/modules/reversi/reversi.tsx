'use client';

import classNames from 'classnames';
import { useCallback, useEffect, useMemo } from 'react';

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
import { outcomeFor } from '@/libraries/utilities/game/two-player';
import { type IndexMove, parseIndexMove } from '@/libraries/utilities/online/online-moves';
import layout from '@/styles/layout.module.scss';

import {
  applyMove,
  type Board,
  chooseCpuMove,
  countDiscs,
  emptyBoard,
  legalMoves,
  nextTurn,
  type Player,
  SIZE,
} from './reversi.logic';
import styles from './reversi.module.scss';

const CPU_DELAY_MS = 600;
const FINISH_DELAY_MS = 900;

interface Move {
  index: number;
  player: Player;
}

interface Position {
  board: Board;
  lastMove: Move | null;
  /** Who had to pass just now, because no move was possible. */
  passed: null | Player;
  turn: null | Player;
}

const parseCell = (payload: unknown) => parseIndexMove(payload, SIZE * SIZE);

function Reversi({ difficulty, mode, onFinish, online, players, progress }: GameProps) {
  const { t } = useT();
  const later = useLater();

  const { isOnline, localPlayer, sendMove } = useOnlineTurns({
    online,
    onRemoteMove: handleRemoteMove,
    parseMove: parseCell,
  });

  // Two people, on one device or each on their own: either way there is no computer player.
  const local = mode === 'local' || isOnline;

  const {
    controls,
    hasHelp,
    isReviewing,
    play,
    position: { board, lastMove, passed, turn },
    setPosition,
  } = useBoardPosition<Position>({
    createStart: () => ({ board: emptyBoard(), lastMove: null, passed: null, turn: 1 }),
    isOver: (position) => position.turn === null,
    progress,
    suggest: ({ board: shownBoard, turn: player }) => {
      if (player === null) return null;
      const index = chooseCpuMove(shownBoard, player, 'hard');
      const next = applyMove(shownBoard, index, player);

      return { board: next, lastMove: { index, player }, ...nextTurn(next, player) };
    },
  });

  const counts = countDiscs(board);
  const legal = useMemo(() => (turn ? legalMoves(board, turn) : []), [board, turn]);

  const names = useSideNames({ isAgainstCpu: !local, players });

  const humanTurn =
    !isReviewing && turn !== null && (isOnline ? turn === localPlayer : local || turn === 1);

  useTurnCue(isOnline && humanTurn);

  const positionAfter = useCallback(
    (index: number, player: Player): null | Position => {
      // Two very quick taps can both arrive before the board is drawn again.
      if (!legalMoves(board, player).includes(index)) return null;
      const next = applyMove(board, index, player);

      return { board: next, lastMove: { index, player }, ...nextTurn(next, player) };
    },
    [board]
  );

  /** A disc another person placed on their device. */
  function handleRemoteMove(move: IndexMove, player: Player) {
    const next = turn === player ? positionAfter(move.index, player) : null;
    if (next) setPosition(next);
  }

  const press = (index: number) => {
    const next = turn && positionAfter(index, turn);
    if (!next) return;
    play(next);
    if (isOnline) sendMove({ index });
  };

  // The CPU plays white.
  useEffect(() => {
    if (local || turn !== 2) return;

    return later(() => {
      const next = positionAfter(chooseCpuMove(board, 2, difficulty), 2);
      if (next) setPosition(next);
    }, CPU_DELAY_MS);
  }, [board, turn, local, difficulty, later, positionAfter, setPosition]);

  // Report the result once the final position has been on screen for a moment.
  useEffect(() => {
    if (turn !== null) return;

    return later(() => {
      const summary = t('play.reversi.finalCount', { black: counts.black, white: counts.white });
      const winner = counts.black === counts.white ? null : counts.black > counts.white ? 1 : 2;
      onFinish({ isAssisted: hasHelp, outcome: outcomeFor(winner, localPlayer), summary });
    }, FINISH_DELAY_MS);
  }, [turn, counts.black, counts.white, hasHelp, localPlayer, onFinish, later, t]);

  const status = (() => {
    if (turn === null) {
      if (counts.black === counts.white)
        return { text: t('play.reversi.draw'), tone: 'neutral' as const };
      const winner: Player = counts.black > counts.white ? 1 : 2;

      return {
        text: t('play.reversi.winner', { name: names[winner] }),
        tone: winner === 1 ? ('you' as const) : ('cpu' as const),
      };
    }

    const base =
      !local && turn === 2
        ? t('play.reversi.cpuThinking')
        : t('play.reversi.turn', { name: names[turn] });

    return {
      text: passed ? `${t('play.reversi.passed', { name: names[passed] })} ${base}` : base,
      tone: turn === 1 ? ('you' as const) : ('cpu' as const),
    };
  })();

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{
          active: turn === 2,
          label: `${names[2]} (${t('play.reversi.white')})`,
          score: counts.white,
        }}
        middle={t('play.reversi.discs')}
        you={{
          active: turn === 1,
          label: `${names[1]} (${t('play.reversi.black')})`,
          score: counts.black,
        }}
      />

      <div aria-label={t('play.reversi.boardLabel')} className={styles.board} role="group">
        {board.map((disc, index) => {
          const row = Math.floor(index / SIZE) + 1;
          const column = (index % SIZE) + 1;
          const playable = humanTurn && legal.includes(index);

          const state =
            disc === 0
              ? playable
                ? t('play.reversi.legal')
                : t('play.reversi.empty')
              : disc === 1
                ? t('play.reversi.black')
                : t('play.reversi.white');

          return (
            <button
              aria-label={t('play.reversi.cellLabel', { column, row, state })}
              className={classNames(
                styles.cell,
                playable && styles.playable,
                lastMove?.index === index && styles.last
              )}
              disabled={!playable}
              key={index}
              onClick={() => press(index)}
              type="button"
            >
              {disc !== 0 && (
                <span
                  className={classNames(styles.disc, disc === 1 ? styles.black : styles.white)}
                />
              )}

              {playable && <span className={styles.hint} />}
            </button>
          );
        })}
      </div>

      <BoardControls {...controls} isTakingBackAllowed={!isOnline} />

      <StatusLine tone={status.tone}>{status.text}</StatusLine>
    </div>
  );
}

Reversi.displayName = 'Reversi';

export default Reversi;
