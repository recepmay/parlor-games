'use client';

import classNames from 'classnames';
import { useMemo, useState } from 'react';

import type { GameProps, GameResult } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import BoardControls from '@/components/molecules/board-controls/board-controls';
import { useT } from '@/libraries/contexts/i18n-context';
import { useBoardPosition } from '@/libraries/hooks/game/use-board-position';
import { useCpuTurn } from '@/libraries/hooks/game/use-cpu-turn';
import { useGridNavigation } from '@/libraries/hooks/game/use-grid-navigation';
import { useMatchResult } from '@/libraries/hooks/game/use-match-result';
import { useSideNames } from '@/libraries/hooks/game/use-side-names';
import { useTurnCue } from '@/libraries/hooks/game/use-turn-cue';
import { useOnlineTurns } from '@/libraries/hooks/online/use-online-turns';
import { outcomeFor, type Player } from '@/libraries/utilities/game/two-player';
import { parseSquareMove, type SquareMove } from '@/libraries/utilities/online/online-moves';
import layout from '@/styles/layout.module.scss';

import {
  BOARD_SIZE,
  chooseCpuMove,
  columnOf,
  countPieces,
  isDarkSquare,
  legalMoves,
  newGame,
  playMove,
  rowOf,
} from './checkers.logic';
import styles from './checkers.module.scss';

type Refusal = 'illegalMove' | 'mustCapture' | 'mustContinue' | 'noPiece' | 'stuck';

const SQUARES = Array.from({ length: BOARD_SIZE * BOARD_SIZE }, (_, square) => square);

const parseSquares = (payload: unknown) => parseSquareMove(payload, BOARD_SIZE * BOARD_SIZE);

function Checkers({ difficulty, mode, onFinish, online, players, progress }: GameProps) {
  const { t } = useT();

  const {
    controls,
    hasHelp,
    isReviewing,
    play,
    position: game,
    setPosition: setGame,
  } = useBoardPosition({
    createStart: newGame,
    isOver: ({ status }) => status !== 'playing',
    progress,
    suggest: (position) => {
      const move = chooseCpuMove(position, 'hard');
      const played = move && playMove(position, move.from, move.to);

      return played?.ok ? played.state : null;
    },
  });

  const [selected, setSelected] = useState<null | number>(null);
  const [refusal, setRefusal] = useState<null | Refusal>(null);
  const navigation = useGridNavigation(BOARD_SIZE, BOARD_SIZE * BOARD_SIZE);

  const { isOnline, localPlayer, sendMove } = useOnlineTurns({
    online,
    onRemoteMove: handleRemoteMove,
    parseMove: parseSquares,
  });

  const isAgainstCpu = mode === 'cpu';
  const names = useSideNames({ isAgainstCpu, players });
  const { 1: firstName, 2: secondName } = names;
  const playing = game.status === 'playing' && !isReviewing;
  const isMyTurn = (!isOnline && !isAgainstCpu) || game.turn === localPlayer;
  useTurnCue(isOnline && playing && isMyTurn);

  const moves = useMemo(() => (isMyTurn ? legalMoves(game) : []), [game, isMyTurn]);
  const movablePieces = useMemo(() => new Set(moves.map((move) => move.from)), [moves]);

  const destinations = useMemo(
    () => new Set(moves.filter((move) => move.from === selected).map((move) => move.to)),
    [moves, selected]
  );

  const captureIsCompulsory = moves.some((move) => move.captured !== null);

  useCpuTurn({
    isCpuTurn: isAgainstCpu && playing && game.turn === 2,
    onTurn: playCpuTurn,
    position: game,
  });

  function playCpuTurn() {
    const move = chooseCpuMove(game, difficulty);
    const played = move && playMove(game, move.from, move.to);
    if (played?.ok) setGame(played.state);
  }

  const result = useMemo<GameResult | null>(() => {
    if (game.status === 'playing') return null;
    const loser = game.winner === 1 ? secondName : firstName;

    const summaries = {
      blocked: t('play.checkers.blocked', { name: loser }),
      noPieces: t('play.checkers.noPieces', { name: loser }),
      quietLimit: t('play.checkers.quietLimit'),
    };

    return {
      isAssisted: hasHelp,
      outcome: outcomeFor(game.winner, localPlayer),
      summary: game.endReason ? summaries[game.endReason] : undefined,
    };
  }, [game, hasHelp, t, firstName, secondName, localPlayer]);

  useMatchResult(result, onFinish);

  const refusalTexts: Record<Refusal, string> = {
    illegalMove: t('play.checkers.illegalMove'),
    mustCapture: t('play.checkers.mustCapture'),
    mustContinue: t('play.checkers.mustContinue'),
    noPiece: t('play.checkers.noPiece'),
    stuck: t('play.checkers.stuck'),
  };

  /** A move another person made on their device. */
  function handleRemoteMove(move: SquareMove, player: Player) {
    if (game.turn !== player) return;
    const played = playMove(game, move.from, move.to);
    if (!played.ok) return;
    setGame(played.state);
    setSelected(null);
    setRefusal(null);
  }

  const letGo = () => {
    setSelected(null);
    setRefusal(null);
  };

  const press = (square: number) => {
    if (!playing || !isMyTurn) return;
    const piece = game.board[square];

    if (selected !== null && destinations.has(square)) {
      const move = playMove(game, selected, square);

      if (move.ok) {
        play(move.state);
        if (isOnline) sendMove({ from: selected, to: square });
        setSelected(move.state.mustContinueFrom);
        setRefusal(null);
      } else {
        setRefusal(move.reason === 'finished' ? null : move.reason);
      }

      return;
    }

    if (piece?.owner === game.turn) {
      if (movablePieces.has(square)) {
        setSelected(square);
        setRefusal(null);
      } else {
        setRefusal(
          game.mustContinueFrom !== null
            ? 'mustContinue'
            : captureIsCompulsory
              ? 'mustCapture'
              : 'stuck'
        );
      }

      return;
    }

    setRefusal(selected === null ? 'noPiece' : 'illegalMove');
  };

  const status = (() => {
    const tone = game.turn === 1 ? ('you' as const) : ('cpu' as const);

    if (game.status === 'won' && game.winner) {
      return { text: t('play.checkers.winner', { name: names[game.winner] }), tone };
    }

    if (game.status === 'draw') return { text: t('play.checkers.draw'), tone: 'neutral' as const };
    if (refusal) return { text: refusalTexts[refusal], tone: 'danger' as const };

    if (game.mustContinueFrom !== null) {
      return { text: t('play.checkers.keepCapturing', { name: names[game.turn] }), tone };
    }

    if (captureIsCompulsory)
      return { text: t('play.checkers.turnWithCapture', { name: names[game.turn] }), tone };

    return { text: t('play.checkers.turn', { name: names[game.turn] }), tone };
  })();

  const describeSquare = (square: number) => {
    if (!isDarkSquare(square)) return t('play.checkers.lightSquare');
    const piece = game.board[square];
    if (!piece) return t('play.checkers.emptySquare');
    const name = names[piece.owner];

    return piece.kind === 'king'
      ? t('play.checkers.king', { name })
      : t('play.checkers.man', { name });
  };

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{ active: playing && game.turn === 2, label: names[2], score: countPieces(game, 2) }}
        middle={t('play.checkers.pieces')}
        you={{ active: playing && game.turn === 1, label: names[1], score: countPieces(game, 1) }}
      />

      <div aria-label={t('play.checkers.boardLabel')} className={styles.board} role="group">
        {SQUARES.map((square) => {
          const piece = game.board[square];
          const dark = isDarkSquare(square);
          const isTarget = destinations.has(square);
          const isSelected = selected === square;
          // The piece that just moved here starts from the square it left and slides across.
          const cameFrom = game.lastMove?.to === square ? game.lastMove.from : null;

          const detail = isSelected
            ? t('play.checkers.selected')
            : isTarget
              ? t('play.checkers.canMoveHere')
              : playing && movablePieces.has(square)
                ? t('play.checkers.canMove')
                : null;

          const label = t('play.checkers.cellLabel', {
            column: columnOf(square) + 1,
            content: describeSquare(square),
            row: rowOf(square) + 1,
          });

          return (
            <button
              {...navigation.cellProps(square)}
              aria-disabled={!dark || !playing}
              aria-label={detail ? t('play.checkers.cellDetail', { detail, label }) : label}
              className={classNames(
                styles.square,
                dark ? styles.dark : styles.light,
                isSelected && styles.selected,
                isTarget && styles.target,
                game.lastMove &&
                  (game.lastMove.to === square || game.lastMove.from === square) &&
                  styles.recent
              )}
              key={square}
              onClick={() => press(square)}
              type="button"
            >
              {piece && (
                <span
                  className={classNames(
                    styles.piece,
                    piece.owner === 1 ? styles.first : styles.second,
                    piece.kind === 'king' && styles.king,
                    cameFrom && styles.slides
                  )}
                  style={
                    cameFrom
                      ? ({
                          '--from-column': columnOf(cameFrom) - columnOf(square),
                          '--from-row': rowOf(cameFrom) - rowOf(square),
                        } as React.CSSProperties)
                      : undefined
                  }
                />
              )}
            </button>
          );
        })}
      </div>

      <BoardControls {...controls} isTakingBackAllowed={!isOnline} onTakenBack={letGo} />

      <StatusLine tone={status.tone}>{status.text}</StatusLine>
    </div>
  );
}

Checkers.displayName = 'Checkers';

export default Checkers;
