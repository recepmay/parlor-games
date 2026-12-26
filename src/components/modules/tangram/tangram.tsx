'use client';

import { type KeyboardEvent, type PointerEvent, useEffect, useMemo, useRef, useState } from 'react';

import type { GameProps, GameResult } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import Button from '@/components/molecules/button/button';
import { useT } from '@/libraries/contexts/i18n-context';
import { useBestTime } from '@/libraries/hooks/game/use-best-time';
import { useKeepRun, useRunStart } from '@/libraries/hooks/game/use-kept-run';
import { useMatchResult } from '@/libraries/hooks/game/use-match-result';
import { useSecondTick } from '@/libraries/hooks/game/use-second-tick';
import { arrowKeySteps } from '@/libraries/utilities/browser/keyboard';
import { formatClock } from '@/libraries/utilities/game/clock';
import { freshSeed } from '@/libraries/utilities/game/seeded-random';
import layout from '@/styles/layout.module.scss';

import type { Polygon } from './tangram.geometry';
import type { PieceKind } from './tangram.pieces';

import {
  AREA_HEIGHT,
  AREA_WIDTH,
  createGame,
  dropPiece,
  flipPiece,
  isSolved,
  KEY_STEP,
  movePiece,
  nextTarget,
  placedCount,
  placeHint,
  polygonOf,
  rotatePiece,
  RULES,
  type TangramPiece,
  type TangramState,
  TARGETS_PER_GAME,
} from './tangram.logic';
import styles from './tangram.module.scss';

const DEGREES_PER_STEP = 45;

const pointsOf = (polygon: Polygon): string =>
  polygon.map((point) => `${point.x.toFixed(3)},${point.y.toFixed(3)}`).join(' ');

const KEY_MOVES = arrowKeySteps(KEY_STEP);

interface Drag {
  id: number;
  offsetX: number;
  offsetY: number;
}

function Tangram({ difficulty, onFinish, progress }: GameProps) {
  const { t } = useT();
  const rules = RULES[difficulty];
  const bestTime = useBestTime(`tangram-${difficulty}`);

  const start = useRunStart(progress, () => ({
    game: createGame(difficulty, freshSeed()),
    seconds: 0,
  }));

  const [game, setGame] = useState<TangramState>(start.game);
  const [selected, setSelected] = useState<null | number>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [message, setMessage] = useState<'blocked' | 'hint' | 'none' | 'snapped'>('none');
  const [seconds, setSeconds] = useState(start.seconds);
  const board = useRef<SVGSVGElement>(null);
  const activeDrag = useRef<Drag | null>(null);
  const isSolvedNow = isSolved(game);
  const isLastTarget = game.targetNumber >= TARGETS_PER_GAME;
  const isFinished = isSolvedNow && isLastTarget;
  useKeepRun(progress, game !== start.game && !isFinished ? { game } : null, seconds);

  useSecondTick({
    isRunning: !isFinished,
    onSecond: () => setSeconds((current) => current + 1),
  });

  const result = useMemo<GameResult | null>(
    () =>
      isFinished
        ? {
            headline: t('play.tangram.winHeadline'),
            isAssisted: game.hintsUsed > 0,
            outcome: 'win',
            summary: t('play.tangram.summary', {
              hints: game.hintsUsed,
              time: formatClock(seconds),
            }),
          }
        : null,
    [game.hintsUsed, isFinished, seconds, t]
  );

  useMatchResult(result, onFinish);
  const finishedSeconds = isFinished ? seconds : null;
  useEffect(() => {
    if (finishedSeconds !== null) bestTime.submit(finishedSeconds);
  }, [bestTime, finishedSeconds]);

  const kindName = (kind: PieceKind): string => {
    switch (kind) {
      case 'large':
        return t('play.tangram.kindLarge');
      case 'medium':
        return t('play.tangram.kindMedium');
      case 'parallelogram':
        return t('play.tangram.kindParallelogram');
      case 'small':
        return t('play.tangram.kindSmall');
      case 'square':
        return t('play.tangram.kindSquare');
    }
  };

  const restart = () => {
    setGame(createGame(difficulty, freshSeed()));
    setSelected(null);
    setDrag(null);
    setMessage('none');
    setSeconds(0);
  };

  /** Applies a change to one piece, then tries to drop it, so that a piece in the right place snaps in. */
  const change = (
    id: number,
    apply: (current: TangramState) => TangramState,
    shouldDrop: boolean
  ) => {
    setGame((current) => {
      const changed = apply(current);
      if (!shouldDrop) return changed;
      const outcome = dropPiece(changed, id);
      if (outcome.result === 'snapped') setMessage('snapped');
      else if (outcome.result === 'blocked') setMessage('blocked');

      return outcome.state;
    });
  };

  const unitsOf = (event: PointerEvent<SVGElement>) => {
    const box = board.current?.getBoundingClientRect();
    if (!box || box.width === 0) return { x: 0, y: 0 };

    return {
      x: ((event.clientX - box.left) / box.width) * AREA_WIDTH,
      y: ((event.clientY - box.top) / box.height) * AREA_HEIGHT,
    };
  };

  const startDrag = (event: PointerEvent<SVGPolygonElement>, piece: TangramPiece) => {
    if (piece.isPlaced) return;
    // Stops the browser starting its own drag, text selection or long-press menu on the piece.
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    const pointer = unitsOf(event);
    setSelected(piece.id);
    setMessage('none');
    const nextDrag = { id: piece.id, offsetX: pointer.x - piece.x, offsetY: pointer.y - piece.y };
    activeDrag.current = nextDrag;
    setDrag(nextDrag);
    setGame((current) => movePiece(current, piece.id, piece.x, piece.y));
  };

  const continueDrag = (event: PointerEvent<SVGPolygonElement>, piece: TangramPiece) => {
    if (drag?.id !== piece.id) return;
    const pointer = unitsOf(event);
    setGame((current) =>
      movePiece(current, piece.id, pointer.x - drag.offsetX, pointer.y - drag.offsetY)
    );
  };

  /** Runs for pointer up, cancel and lost capture. The ref makes sure that a drag ends exactly once. */
  const endDrag = (piece: TangramPiece) => {
    if (activeDrag.current?.id !== piece.id) return;
    activeDrag.current = null;
    setDrag(null);
    change(piece.id, (current) => current, true);
  };

  const handleKey = (event: KeyboardEvent<SVGPolygonElement>, piece: TangramPiece) => {
    if (piece.isPlaced) return;
    const step = KEY_MOVES[event.key];

    if (step) {
      event.preventDefault();
      change(
        piece.id,
        (current) => movePiece(current, piece.id, piece.x + step.x, piece.y + step.y),
        true
      );

      return;
    }

    const key = event.key.toLowerCase();

    if (key === 'r' || key === 'q') {
      event.preventDefault();
      change(piece.id, (current) => rotatePiece(current, piece.id, key === 'r' ? 1 : -1), true);
    } else if (key === 'f') {
      event.preventDefault();
      change(piece.id, (current) => flipPiece(current, piece.id), true);
    }
  };

  const selectedPiece = game.pieces.find((piece) => piece.id === selected);
  const canAct = selectedPiece !== undefined && !selectedPiece.isPlaced;

  const rotateSelected = (steps: number) => {
    if (selected !== null)
      change(selected, (current) => rotatePiece(current, selected, steps), true);
  };

  const status = isSolvedNow
    ? {
        text: isLastTarget ? t('play.tangram.done') : t('play.tangram.targetDone'),
        tone: 'success' as const,
      }
    : message === 'snapped'
      ? { text: t('play.tangram.snapped'), tone: 'success' as const }
      : message === 'blocked'
        ? { text: t('play.tangram.blocked'), tone: 'danger' as const }
        : message === 'hint'
          ? { text: t('play.tangram.hinted'), tone: 'neutral' as const }
          : { text: t('play.tangram.prompt'), tone: 'neutral' as const };

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{ label: t('play.tangram.time'), neutral: true, score: formatClock(seconds) }}
        middle={t('play.tangram.target', { number: game.targetNumber, total: TARGETS_PER_GAME })}
        you={{
          label: t('play.tangram.placed'),
          neutral: true,
          score: `${placedCount(game)}/${game.pieces.length}`,
        }}
      />

      <svg
        aria-label={t('play.tangram.boardLabel')}
        className={styles.board}
        ref={board}
        role="group"
        viewBox={`0 0 ${AREA_WIDTH} ${AREA_HEIGHT}`}
      >
        <g aria-hidden className={styles.silhouetteGroup}>
          {game.target.slots.map((slot, index) => (
            <polygon className={styles.silhouette} key={index} points={pointsOf(slot.polygon)} />
          ))}

          {rules.showSeams
            ? game.target.slots.map((slot, index) => (
                <polygon
                  className={styles.seam}
                  key={`seam-${index}`}
                  points={pointsOf(slot.polygon)}
                />
              ))
            : null}
        </g>

        <line aria-hidden className={styles.trayLine} x1={0} x2={AREA_WIDTH} y1={9.2} y2={9.2} />

        {game.pieceOrder.map((id) => {
          const piece = game.pieces[id] as TangramPiece;
          const isSelected = selected === id && !piece.isPlaced;

          return (
            <polygon
              aria-label={t('play.tangram.pieceLabel', {
                kind: kindName(piece.kind),
                state: piece.isPlaced
                  ? t('play.tangram.statePlaced')
                  : t('play.tangram.stateLoose'),
                turn: piece.rotation * DEGREES_PER_STEP,
              })}
              className={`${styles.piece} ${styles[`piece${id}`]} ${piece.isPlaced ? styles.placed : ''} ${isSelected ? styles.selected : ''}`}
              key={id}
              onBlur={() => undefined}
              onContextMenu={(event) => event.preventDefault()}
              onDragStart={(event) => event.preventDefault()}
              onFocus={() => !piece.isPlaced && setSelected(id)}
              onKeyDown={(event) => handleKey(event, piece)}
              onLostPointerCapture={() => endDrag(piece)}
              onPointerCancel={() => endDrag(piece)}
              onPointerDown={(event) => startDrag(event, piece)}
              onPointerMove={(event) => continueDrag(event, piece)}
              onPointerUp={() => endDrag(piece)}
              points={pointsOf(polygonOf(piece))}
              role="button"
              tabIndex={piece.isPlaced ? -1 : 0}
            />
          );
        })}
      </svg>

      <StatusLine tone={status.tone}>{status.text}</StatusLine>

      <div className={styles.actions}>
        <Button
          disabled={!canAct}
          icon="back"
          onClick={() => rotateSelected(-1)}
          variant="secondary"
        >
          {t('play.tangram.rotateLeft')}
        </Button>

        <Button
          disabled={!canAct}
          icon="next"
          iconAfter
          onClick={() => rotateSelected(1)}
          variant="secondary"
        >
          {t('play.tangram.rotateRight')}
        </Button>

        <Button
          disabled={!canAct || selectedPiece?.kind !== 'parallelogram'}
          onClick={() =>
            selected !== null && change(selected, (current) => flipPiece(current, selected), true)
          }
          variant="secondary"
        >
          {t('play.tangram.flip')}
        </Button>
      </div>

      <div className={styles.actions}>
        {/* One place for both, because a solved puzzle has no use for another hint. */}
        {isSolvedNow && !isLastTarget ? (
          <Button
            onClick={() => {
              setGame((current) => nextTarget(current));
              setSelected(null);
              setMessage('none');
            }}
            variant="accent"
          >
            {t('play.tangram.nextTarget')}
          </Button>
        ) : (
          <Button
            disabled={isSolvedNow}
            onClick={() => {
              setGame((current) => placeHint(current, Math.random()).state);
              setMessage('hint');
            }}
            variant="secondary"
          >
            {t('play.tangram.hint')}
          </Button>
        )}

        <Button icon="restart" onClick={restart} variant="restart">
          {t('play.tangram.restart')}
        </Button>
      </div>

      <p className={layout.hint}>
        {t('play.tangram.help', {
          best: bestTime.best === null ? t('play.tangram.noBest') : formatClock(bestTime.best),
        })}
      </p>
    </div>
  );
}

Tangram.displayName = 'Tangram';

export default Tangram;
