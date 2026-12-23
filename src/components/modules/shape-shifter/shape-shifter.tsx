'use client';

import classNames from 'classnames';
import { useCallback, useEffect, useMemo, useState } from 'react';

import type { GameProps, GameResult } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import TimerBar from '@/components/atoms/timer-bar/timer-bar';
import Button from '@/components/molecules/button/button';
import StartGate from '@/components/molecules/start-gate/start-gate';
import { useT } from '@/libraries/contexts/i18n-context';
import { useBestScore } from '@/libraries/hooks/use-best-score';
import { useMatchResult } from '@/libraries/hooks/use-match-result';
import { useWindowKey } from '@/libraries/hooks/use-window-key';
import { focusOnMount } from '@/libraries/utilities/focus';
import { freshSeed } from '@/libraries/utilities/seeded-random';
import { startVisibleInterval } from '@/libraries/utilities/visible-interval';
import layout from '@/styles/layout.module.scss';

import {
  coveredCells,
  createGame,
  evaluate,
  isWon,
  moveSelected,
  nextPuzzle,
  type Piece,
  placeHint,
  placeSelected,
  PUZZLES_PER_GAME,
  PUZZLES_TO_WIN,
  returnSelected,
  rotateSelected,
  secondsForPuzzle,
  selectPiece,
  type ShifterState,
  tick,
  turnCells,
} from './shape-shifter.logic';
import styles from './shape-shifter.module.scss';

const ARROW_STEPS: Readonly<Record<string, [number, number]>> = {
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
};
const PIECE_COLOUR_COUNT = 7;

interface PieceButtonProps {
  colourClass: string | undefined;
  isPlaced: boolean;
  isSelected: boolean;
  onSelect: () => void;
  piece: Piece;
  quarterTurns: number;
}

/** A piece in the tray, drawn small in the way it is turned. */
function PieceButton({
  colourClass,
  isPlaced,
  isSelected,
  onSelect,
  piece,
  quarterTurns,
}: PieceButtonProps) {
  const { t } = useT();
  const cells = turnCells(piece.cells, quarterTurns);
  const width = Math.max(...cells.map((cell) => cell.column)) + 1;
  const height = Math.max(...cells.map((cell) => cell.row)) + 1;
  const occupied = new Set(cells.map((cell) => `${cell.column},${cell.row}`));

  return (
    <button
      aria-label={t(isPlaced ? 'play.shapeShifter.pieceOnBoard' : 'play.shapeShifter.pieceInTray', {
        piece: piece.id,
      })}
      aria-pressed={isSelected}
      className={classNames(
        styles.piece,
        isSelected && styles.pieceSelected,
        isPlaced && styles.piecePlaced
      )}
      onClick={onSelect}
      type="button"
    >
      <span className={styles.pieceNumber}>{piece.id}</span>
      <span
        aria-hidden="true"
        className={styles.miniGrid}
        style={{ '--mini-columns': width } as React.CSSProperties}
      >
        {Array.from({ length: width * height }, (_, index) => {
          const key = `${index % width},${Math.floor(index / width)}`;
          return (
            <span
              className={classNames(
                styles.miniCell,
                occupied.has(key) && colourClass,
                occupied.has(key) && styles.miniFilled
              )}
              key={key}
            />
          );
        })}
      </span>
    </button>
  );
}

function ShapeShifter({ difficulty, onFinish }: GameProps) {
  const { t } = useT();
  const [game, setGame] = useState<ShifterState>(() => createGame(difficulty, freshSeed()));
  const [hasStarted, setHasStarted] = useState(false);
  const best = useBestScore(`shape-shifter:${difficulty}`);
  const { submit } = best;

  const isPlaying = game.phase === 'playing';
  const pieceCount = game.puzzle.pieces.length;
  const totalSeconds = secondsForPuzzle(difficulty, pieceCount);
  const evaluation = useMemo(() => evaluate(game), [game]);

  // The clock of a puzzle: one tick a second while the puzzle is being played.
  useEffect(() => {
    if (!hasStarted || !isPlaying) return;
    return startVisibleInterval(() => setGame((current) => tick(current)), 1000);
  }, [hasStarted, isPlaying, game.puzzleNumber]);

  const apply = useCallback(
    (change: (current: ShifterState) => ShifterState) => setGame((current) => change(current)),
    []
  );

  const goToNext = () => {
    const next = nextPuzzle(game);
    setGame(next);
    if (next.phase === 'finished') submit(next.score);
  };

  useWindowKey(
    'keydown',
    (event) => {
      const step = ARROW_STEPS[event.key];
      if (step) {
        event.preventDefault();
        apply((current) => moveSelected(current, step[0], step[1]));
      } else if (event.key === 'r' || event.key === 'R') {
        apply(rotateSelected);
      } else if (event.key === 'Delete' || event.key === 'Backspace') {
        apply(returnSelected);
      }
    },
    { enabled: hasStarted && isPlaying }
  );

  const result = useMemo<GameResult | null>(() => {
    if (game.phase !== 'finished') return null;
    return {
      headline: t('play.shapeShifter.headline', {
        solved: game.solvedCount,
        total: PUZZLES_PER_GAME,
      }),
      outcome: isWon(game) ? 'win' : 'lose',
      summary: t('play.shapeShifter.summary', { score: game.score }),
    };
  }, [game, t]);
  useMatchResult(result, onFinish);

  /** Which piece covers each board cell, by cell key. */
  const pieceAtCell = useMemo(() => {
    const covering = new Map<string, number>();
    for (const piece of game.puzzle.pieces) {
      const placement = game.placements[piece.id];
      if (!placement) continue;
      for (const cell of coveredCells(piece, placement)) {
        covering.set(`${cell.column},${cell.row}`, piece.id);
      }
    }
    return covering;
  }, [game.placements, game.puzzle.pieces]);
  const targetKeys = useMemo(
    () => new Set(game.puzzle.target.map((cell) => `${cell.column},${cell.row}`)),
    [game.puzzle.target]
  );
  const overlappingKeys = new Set(
    evaluation.overlapping.map((cell) => `${cell.column},${cell.row}`)
  );

  const boardSize = game.puzzle.boardSize;
  const colourClass = (id: number) => styles[`piece${((id - 1) % PIECE_COLOUR_COUNT) + 1}`];

  const describeCell = (column: number, row: number) => {
    const key = `${column},${row}`;
    const pieceId = pieceAtCell.get(key);
    const state = pieceId
      ? t('play.shapeShifter.cellPiece', { piece: pieceId })
      : targetKeys.has(key)
        ? t('play.shapeShifter.cellTarget')
        : t('play.shapeShifter.cellEmpty');
    return t('play.shapeShifter.cellLabel', { column: column + 1, row: row + 1, state });
  };

  const handleCellClick = (column: number, row: number) => {
    const occupant = pieceAtCell.get(`${column},${row}`);
    if (game.selectedId === null && occupant) apply((current) => selectPiece(current, occupant));
    else apply((current) => placeSelected(current, { column, row }));
  };

  const status = (() => {
    if (game.phase === 'solved')
      return { text: t('play.shapeShifter.statusSolved'), tone: 'success' as const };
    if (game.phase === 'timeUp')
      return { text: t('play.shapeShifter.statusTimeUp'), tone: 'danger' as const };
    if (game.selectedId !== null) {
      return {
        text: t('play.shapeShifter.statusSelected', { piece: game.selectedId }),
        tone: 'you' as const,
      };
    }
    return { text: t('play.shapeShifter.statusPick'), tone: 'neutral' as const };
  })();

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{ label: t('play.shapeShifter.bestLabel'), neutral: true, score: best.best }}
        middle={
          <span>
            {t('play.shapeShifter.puzzleOf', {
              number: game.puzzleNumber,
              total: PUZZLES_PER_GAME,
            })}
            <br />
            {t('play.shapeShifter.solved', { goal: PUZZLES_TO_WIN, solved: game.solvedCount })}
          </span>
        }
        you={{ label: t('play.shapeShifter.scoreLabel'), score: game.score }}
      />

      <TimerBar
        durationMs={totalSeconds * 1000}
        label={t('play.shapeShifter.timerLabel', { seconds: game.secondsLeft })}
        runKey={`${game.puzzleNumber}-${game.phase}`}
        running={hasStarted && isPlaying}
      />

      <StartGate
        isWaiting={!hasStarted}
        label={t('play.shapeShifter.start')}
        onStart={() => setHasStarted(true)}
      >
        <div className={styles.workspace}>
          <div
            aria-label={t('play.shapeShifter.boardLabel')}
            className={styles.board}
            role="group"
            style={{ '--board-size': boardSize } as React.CSSProperties}
          >
            {Array.from({ length: boardSize * boardSize }, (_, index) => {
              const column = index % boardSize;
              const row = Math.floor(index / boardSize);
              const key = `${column},${row}`;
              const pieceId = pieceAtCell.get(key);
              return (
                <button
                  aria-label={describeCell(column, row)}
                  className={classNames(
                    styles.cell,
                    targetKeys.has(key) && styles.target,
                    pieceId && styles.filled,
                    pieceId && colourClass(pieceId),
                    pieceId === game.selectedId && styles.selected,
                    overlappingKeys.has(key) && styles.overlap
                  )}
                  disabled={!isPlaying}
                  key={key}
                  onClick={() => handleCellClick(column, row)}
                  type="button"
                >
                  {pieceId}
                </button>
              );
            })}
          </div>

          <ul aria-label={t('play.shapeShifter.trayLabel')} className={styles.tray}>
            {game.puzzle.pieces.map((piece) => (
              <li key={piece.id}>
                <PieceButton
                  colourClass={colourClass(piece.id)}
                  isPlaced={Boolean(game.placements[piece.id])}
                  isSelected={piece.id === game.selectedId}
                  onSelect={() => apply((current) => selectPiece(current, piece.id))}
                  piece={piece}
                  quarterTurns={game.placements[piece.id]?.quarterTurns ?? 0}
                />
              </li>
            ))}
          </ul>
        </div>
      </StartGate>

      <StatusLine tone={status.tone}>{status.text}</StatusLine>

      {isPlaying ? (
        <div className={styles.actions}>
          <Button
            disabled={game.selectedId === null}
            onClick={() => apply(rotateSelected)}
            variant="secondary"
          >
            {t('play.shapeShifter.rotate')}
          </Button>
          <Button
            disabled={game.selectedId === null || !game.placements[game.selectedId]}
            onClick={() => apply(returnSelected)}
            variant="secondary"
          >
            {t('play.shapeShifter.returnPiece')}
          </Button>
          <Button onClick={() => apply(placeHint)} variant="ghost">
            {t('play.shapeShifter.hint')}
          </Button>
        </div>
      ) : (
        <div className={styles.actions}>
          {(game.phase === 'solved' || game.phase === 'timeUp') && (
            <Button icon="next" onClick={goToNext} ref={focusOnMount} variant="accent">
              {game.puzzleNumber >= PUZZLES_PER_GAME
                ? t('play.shapeShifter.finish')
                : t('play.shapeShifter.nextPuzzle')}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

ShapeShifter.displayName = 'ShapeShifter';
PieceButton.displayName = 'PieceButton';

export default ShapeShifter;
