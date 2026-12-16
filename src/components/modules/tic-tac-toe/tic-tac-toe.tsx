'use client';

import classNames from 'classnames';
import { useCallback, useEffect, useRef, useState } from 'react';

import type { GameProps } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import Button from '@/components/molecules/button/button';
import { useT } from '@/libraries/contexts/i18n-context';
import { useLater } from '@/libraries/hooks/use-later';
import layout from '@/styles/layout.module.scss';

import {
  type Board,
  chooseCpuMove,
  emptyBoard,
  getWinner,
  isFull,
  type Mark,
  other,
} from './tic-tac-toe.logic';
import styles from './tic-tac-toe.module.scss';

const ROUNDS_TO_WIN = 2;

interface RoundEnd {
  line: readonly number[];
  winner: Mark | null;
}

function OMark() {
  return (
    <svg
      aria-hidden="true"
      className={classNames(styles.mark, styles.markNought)}
      viewBox="0 0 100 100"
    >
      <circle cx="50" cy="50" pathLength={1} r="27" />
    </svg>
  );
}

function TicTacToe({ difficulty, mode, onFinish }: GameProps) {
  const { t } = useT();
  const later = useLater();
  const [board, setBoard] = useState<Board>(emptyBoard);
  const [turn, setTurn] = useState<Mark>('X');
  const [roundIndex, setRoundIndex] = useState(0);
  const [scores, setScores] = useState<Record<Mark, number>>({ O: 0, X: 0 });
  const [roundEnd, setRoundEnd] = useState<null | RoundEnd>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const local = mode === 'local';

  const matchWinner: Mark | null =
    scores.X >= ROUNDS_TO_WIN ? 'X' : scores.O >= ROUNDS_TO_WIN ? 'O' : null;

  const play = useCallback((index: number, mark: Mark) => {
    setBoard((current) => {
      if (current[index] !== null) return current;
      const next = current.map((cell, cellIndex) => (cellIndex === index ? mark : cell));
      const win = getWinner(next);
      if (win) {
        setRoundEnd({ line: win.line, winner: win.mark });
        setScores((previousScores) => ({
          ...previousScores,
          [win.mark]: previousScores[win.mark] + 1,
        }));
      } else if (isFull(next)) {
        setRoundEnd({ line: [], winner: null });
      } else {
        setTurn(other(mark));
      }
      return next;
    });
  }, []);

  // CPU plays O.
  useEffect(() => {
    if (local || turn !== 'O' || roundEnd || matchWinner) return;
    return later(() => play(chooseCpuMove(board, 'O', difficulty), 'O'), 450);
  }, [board, turn, roundEnd, matchWinner, local, difficulty, later, play]);

  // Report the match once the final board has been seen for a moment.
  useEffect(() => {
    if (!matchWinner) return;
    return later(() => {
      onFinish({
        outcome: matchWinner === 'X' ? 'win' : 'lose',
        summary: t('race.summary', { cpu: scores.O, you: scores.X }),
      });
    }, 900);
  }, [matchWinner, scores, onFinish, later, t]);

  useEffect(() => {
    if (roundEnd && !matchWinner) nextRef.current?.focus();
  }, [roundEnd, matchWinner]);

  const startNextRound = () => {
    const nextIndex = roundIndex + 1;
    setRoundIndex(nextIndex);
    setBoard(emptyBoard());
    setRoundEnd(null);
    setTurn(nextIndex % 2 === 0 ? 'X' : 'O'); // the starter alternates each round
  };

  const names = {
    O: local ? t('common.player2') : t('common.cpu'),
    X: local ? t('common.player1') : t('common.you'),
  };

  const status = (() => {
    if (roundEnd) {
      if (!roundEnd.winner)
        return { text: t('play.ticTacToe.drawReplay'), tone: 'neutral' as const };
      return {
        text:
          roundEnd.winner === 'X' && !local
            ? t('play.ticTacToe.roundWonYou')
            : t('play.ticTacToe.roundWon', { name: names[roundEnd.winner] }),
        tone: roundEnd.winner === 'X' ? ('you' as const) : ('cpu' as const),
      };
    }
    if (!local && turn === 'O')
      return { text: t('play.ticTacToe.cpuThinking'), tone: 'cpu' as const };
    return {
      text: t('play.ticTacToe.turn', { mark: turn, name: names[turn] }),
      tone: turn === 'X' ? ('you' as const) : ('cpu' as const),
    };
  })();

  const humanTurn = !roundEnd && !matchWinner && (local || turn === 'X');

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{
          active: !roundEnd && !matchWinner && turn === 'O',
          label: `${names.O} (O)`,
          score: scores.O,
        }}
        middle={t('play.ticTacToe.firstTo', { count: ROUNDS_TO_WIN })}
        you={{ active: humanTurn && turn === 'X', label: `${names.X} (X)`, score: scores.X }}
      />

      <div aria-label={t('play.ticTacToe.boardLabel')} className={styles.board} role="grid">
        {board.map((cell, index) => {
          const row = Math.floor(index / 3) + 1;
          const col = (index % 3) + 1;
          const winning = roundEnd?.line.includes(index);
          const state = cell ?? t('play.ticTacToe.empty');
          return (
            <button
              aria-label={t('play.ticTacToe.cellLabel', { col, row, state })}
              className={classNames(styles.cell, winning && styles.winning, cell && styles.taken)}
              disabled={!humanTurn || cell !== null}
              key={index}
              onClick={() => play(index, turn)}
              role="gridcell"
              type="button"
            >
              {cell === 'X' && <XMark />}
              {cell === 'O' && <OMark />}
            </button>
          );
        })}
      </div>

      <StatusLine tone={status.tone}>{status.text}</StatusLine>
      <div className={layout.actionSlot}>
        {roundEnd && !matchWinner && (
          <Button icon="next" iconAfter onClick={startNextRound} ref={nextRef}>
            {t('play.ticTacToe.nextRound')}
          </Button>
        )}
      </div>
    </div>
  );
}

function XMark() {
  return (
    <svg
      aria-hidden="true"
      className={classNames(styles.mark, styles.markCross)}
      viewBox="0 0 100 100"
    >
      <path d="M24 24 L76 76" pathLength={1} />
      <path d="M76 24 L24 76" pathLength={1} />
    </svg>
  );
}

TicTacToe.displayName = 'TicTacToe';

export default TicTacToe;
