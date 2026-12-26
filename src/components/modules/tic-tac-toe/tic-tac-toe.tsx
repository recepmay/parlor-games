'use client';

import classNames from 'classnames';
import { useCallback, useEffect, useRef, useState } from 'react';

import type { Player } from '@/libraries/utilities/game/two-player';
import type { GameProps } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import Button from '@/components/molecules/button/button';
import { useT } from '@/libraries/contexts/i18n-context';
import { useLater } from '@/libraries/hooks/browser/use-later';
import { useSideNames } from '@/libraries/hooks/game/use-side-names';
import { useTurnCue } from '@/libraries/hooks/game/use-turn-cue';
import { useOnlineTurns } from '@/libraries/hooks/online/use-online-turns';
import layout from '@/styles/layout.module.scss';

import { otherMark } from './tic-tac-toe.logic';
import {
  type Board,
  chooseCpuMove,
  emptyBoard,
  getWinner,
  isFull,
  type Mark,
  type OnlineMessage,
  parseOnlineMessage,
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

/** The first player of a room plays X, the second plays O. */
const markOfPlayer = (player: Player): Mark => (player === 1 ? 'X' : 'O');

function TicTacToe({ difficulty, mode, onFinish, online, players }: GameProps) {
  const { t } = useT();
  const later = useLater();
  const [board, setBoard] = useState<Board>(emptyBoard);
  const [turn, setTurn] = useState<Mark>('X');
  const [roundIndex, setRoundIndex] = useState(0);
  const [scores, setScores] = useState<Record<Mark, number>>({ O: 0, X: 0 });
  const [roundEnd, setRoundEnd] = useState<null | RoundEnd>(null);
  const nextRef = useRef<HTMLButtonElement>(null);

  // Two people on one device, or each on their own device: either way there is no computer player.
  const { isOnline, localPlayer, sendMove, viewer } = useOnlineTurns({
    online,
    onRemoteMove: handleRemoteMessage,
    parseMove: parseOnlineMessage,
  });

  const local = mode === 'local' || isOnline;
  // Null for somebody who only looks on.
  const localMark = localPlayer && markOfPlayer(localPlayer);
  const viewerMark = markOfPlayer(viewer);
  const latestRound = useRef(0);

  const matchWinner: Mark | null =
    scores.X >= ROUNDS_TO_WIN ? 'X' : scores.O >= ROUNDS_TO_WIN ? 'O' : null;

  const play = useCallback(
    (index: number, mark: Mark) => {
      if (board[index] !== null) return;
      const next = board.map((cell, cellIndex) => (cellIndex === index ? mark : cell));
      const win = getWinner(next);
      setBoard(next);

      if (win) {
        setRoundEnd({ line: win.line, winner: win.mark });
        setScores((earlier) => ({ ...earlier, [win.mark]: earlier[win.mark] + 1 }));
      } else if (isFull(next)) {
        setRoundEnd({ line: [], winner: null });
      } else {
        setTurn(otherMark(mark));
      }
    },
    [board]
  );

  // CPU plays O.
  useEffect(() => {
    if (local || turn !== 'O' || roundEnd || matchWinner) return;

    return later(() => play(chooseCpuMove(board, 'O', difficulty), 'O'), 450);
  }, [board, turn, roundEnd, matchWinner, local, difficulty, later, play]);

  const goToRound = useCallback((round: number) => {
    // Both people may press "next round"; the round only starts once.
    if (round <= latestRound.current) return;
    latestRound.current = round;
    setRoundIndex(round);
    setBoard(emptyBoard());
    setRoundEnd(null);
    setTurn(round % 2 === 0 ? 'X' : 'O'); // the starter alternates each round
  }, []);

  /** A mark another person made on their device, or their press of "next round". */
  function handleRemoteMessage(message: OnlineMessage, player: Player) {
    if (message.kind === 'next') {
      if (roundEnd) goToRound(message.round);

      return;
    }

    const mark = markOfPlayer(player);
    if (roundEnd || turn !== mark || board[message.cell] !== null) return;
    play(message.cell, mark);
  }

  const { 1: firstName, 2: secondName } = useSideNames({ isAgainstCpu: !local, players });
  const names = { O: secondName, X: firstName };

  const summary = local
    ? t('race.summaryNamed', {
        first: names.X,
        firstScore: scores.X,
        second: names.O,
        secondScore: scores.O,
      })
    : t('race.summary', { cpu: scores.O, you: scores.X });

  // Report the match once the final board has been seen for a moment.
  useEffect(() => {
    if (!matchWinner) return;

    return later(() => {
      onFinish({
        outcome: matchWinner === viewerMark ? 'win' : 'lose',
        summary,
      });
    }, 900);
  }, [matchWinner, onFinish, later, summary, viewerMark]);

  useEffect(() => {
    if (roundEnd && !matchWinner) nextRef.current?.focus();
  }, [roundEnd, matchWinner]);

  const startNextRound = () => {
    const nextIndex = roundIndex + 1;
    goToRound(nextIndex);
    if (isOnline) sendMove({ kind: 'next', round: nextIndex });
  };

  const markCell = (index: number) => {
    play(index, turn);
    if (isOnline) sendMove({ cell: index, kind: 'mark' });
  };

  const status = (() => {
    if (roundEnd) {
      if (!roundEnd.winner)
        return { text: t('play.ticTacToe.drawReplay'), tone: 'neutral' as const };

      return {
        text:
          roundEnd.winner === localMark && (!local || isOnline)
            ? t('play.ticTacToe.roundWonYou')
            : t('play.ticTacToe.roundWon', { name: names[roundEnd.winner] }),
        tone: roundEnd.winner === localMark ? ('you' as const) : ('cpu' as const),
      };
    }

    if (!local && turn === 'O')
      return { text: t('play.ticTacToe.cpuThinking'), tone: 'cpu' as const };

    return {
      text: t('play.ticTacToe.turn', { mark: turn, name: names[turn] }),
      tone: turn === localMark ? ('you' as const) : ('cpu' as const),
    };
  })();

  const humanTurn =
    !roundEnd && !matchWinner && (isOnline ? turn === localMark : local || turn === 'X');

  useTurnCue(isOnline && humanTurn);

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

      <div aria-label={t('play.ticTacToe.boardLabel')} className={styles.board} role="group">
        {board.map((cell, index) => {
          const row = Math.floor(index / 3) + 1;
          const col = (index % 3) + 1;
          const winning = roundEnd?.line.includes(index);
          const state = cell ?? t('play.ticTacToe.empty');

          return (
            <button
              aria-label={t('play.ticTacToe.cellLabel', { col, row, state })}
              className={classNames(styles.cell, winning && styles.winning)}
              disabled={!humanTurn || cell !== null}
              key={index}
              onClick={() => markCell(index)}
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
        {roundEnd && !matchWinner && localMark && (
          <Button icon="next" iconAfter onClick={startNextRound} ref={nextRef} variant="accent">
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
