'use client';

import classNames from 'classnames';
import { useCallback, useEffect, useMemo, useState } from 'react';

import type { GameProps } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import { useT } from '@/libraries/contexts/i18n-context';
import { useLater } from '@/libraries/hooks/use-later';
import { useOnlineTurns } from '@/libraries/hooks/use-online-turns';
import { useTurnCue } from '@/libraries/hooks/use-turn-cue';
import { type IndexMove, parseIndexMove } from '@/libraries/utilities/online-moves';
import { outcomeFor } from '@/libraries/utilities/two-player';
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

const parseCell = (payload: unknown) => parseIndexMove(payload, SIZE * SIZE);

function Reversi({ difficulty, mode, onFinish, online, players }: GameProps) {
  const { t } = useT();
  const later = useLater();
  const { isOnline, localPlayer, sendMove } = useOnlineTurns({
    online,
    onRemoteMove: handleRemoteMove,
    parseMove: parseCell,
  });
  // Two people, on one device or each on their own: either way there is no computer player.
  const local = mode === 'local' || isOnline;
  const [board, setBoard] = useState<Board>(emptyBoard);
  const [turn, setTurn] = useState<null | Player>(1);
  const [lastMove, setLastMove] = useState<Move | null>(null);
  const [passed, setPassed] = useState<null | Player>(null);

  const counts = countDiscs(board);
  const legal = useMemo(() => (turn ? legalMoves(board, turn) : []), [board, turn]);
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
  };
  const humanTurn = turn !== null && (isOnline ? turn === localPlayer : local || turn === 1);
  useTurnCue(isOnline && humanTurn);

  const play = useCallback((index: number, player: Player) => {
    setBoard((current) => {
      const next = applyMove(current, index, player);
      const following = nextTurn(next, player);
      setLastMove({ index, player });
      setPassed(following.passed);
      setTurn(following.turn);
      return next;
    });
  }, []);

  /** A disc another person placed on their device. */
  function handleRemoteMove(move: IndexMove, player: Player) {
    if (turn !== player || !legalMoves(board, player).includes(move.index)) return;
    play(move.index, player);
  }

  // The CPU plays white.
  useEffect(() => {
    if (local || turn !== 2) return;
    return later(() => play(chooseCpuMove(board, 2, difficulty), 2), CPU_DELAY_MS);
  }, [board, turn, local, difficulty, later, play]);

  // Report the result once the final position has been on screen for a moment.
  useEffect(() => {
    if (turn !== null) return;
    return later(() => {
      const summary = t('play.reversi.finalCount', { black: counts.black, white: counts.white });
      const winner = counts.black === counts.white ? null : counts.black > counts.white ? 1 : 2;
      onFinish({ outcome: outcomeFor(winner, localPlayer), summary });
    }, FINISH_DELAY_MS);
  }, [turn, counts.black, counts.white, localPlayer, onFinish, later, t]);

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
              onClick={() => {
                play(index, turn as Player);
                if (isOnline) sendMove({ index });
              }}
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

      <StatusLine tone={status.tone}>{status.text}</StatusLine>
    </div>
  );
}

Reversi.displayName = 'Reversi';

export default Reversi;
