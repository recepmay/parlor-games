'use client';

import {
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import type { GameProps, GameResult } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import Button from '@/components/molecules/button/button';
import { useT } from '@/libraries/contexts/i18n-context';
import { useWideScreen } from '@/libraries/hooks/browser/use-wide-screen';
import { useBestTime } from '@/libraries/hooks/game/use-best-time';
import { useKeepRun, useRunStart } from '@/libraries/hooks/game/use-kept-run';
import { useMatchResult } from '@/libraries/hooks/game/use-match-result';
import { useSecondTick } from '@/libraries/hooks/game/use-second-tick';
import { arrowKeySteps } from '@/libraries/utilities/browser/keyboard';
import { formatClock } from '@/libraries/utilities/game/clock';
import { freshSeed, randomFromSeed } from '@/libraries/utilities/game/seeded-random';
import layout from '@/styles/layout.module.scss';

import { generatePicture, pictureUrl } from './jigsaw.image';
import {
  areaSize,
  completionPercent,
  createPuzzle,
  dropPiece,
  GRIDS,
  isComplete,
  type JigsawState,
  movePiece,
  moveTray,
  type Piece,
  placedCount,
  placeHint,
} from './jigsaw.logic';
import styles from './jigsaw.module.scss';

const KEY_STEP = 0.25;

const KEY_MOVES = arrowKeySteps(KEY_STEP);

interface Drag {
  id: number;
  offsetX: number;
  offsetY: number;
}

function Jigsaw({ difficulty, onFinish, progress }: GameProps) {
  const { t } = useT();
  const grid = GRIDS[difficulty];
  const bestTime = useBestTime(`jigsaw-${difficulty}`);

  // Beside the picture on a wide screen, so picture, pieces and buttons are in view together.
  const tray = useWideScreen() ? 'beside' : 'below';

  const start = useRunStart(progress, () => {
    const seed = freshSeed();

    return { game: createPuzzle(grid, randomFromSeed(seed + 1), tray), seconds: 0, seed };
  });

  const [seed, setSeed] = useState(start.seed);
  const picture = useMemo(() => pictureUrl(generatePicture(randomFromSeed(seed))), [seed]);
  const [game, setGame] = useState<JigsawState>(start.game);

  if (game.tray !== tray) setGame(moveTray(game, tray));
  const [seconds, setSeconds] = useState(start.seconds);
  const [lastSnap, setLastSnap] = useState<'hint' | 'snap' | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const area = useRef<HTMLDivElement>(null);
  const isFinished = isComplete(game);
  useKeepRun(progress, game !== start.game && !isFinished ? { game, seed } : null, seconds);
  const { height, width } = areaSize(grid, game.tray);

  useSecondTick({
    isRunning: !isFinished,
    onSecond: () => setSeconds((current) => current + 1),
    roundKey: seed,
  });

  const result = useMemo<GameResult | null>(
    () =>
      isFinished
        ? {
            headline: t('play.jigsaw.winHeadline'),
            isAssisted: game.hintsUsed > 0,
            outcome: 'win',
            summary: t('play.jigsaw.summary', {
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

  const restart = () => {
    const next = freshSeed();
    setSeed(next);
    setGame(createPuzzle(grid, randomFromSeed(next + 1), tray));
    setSeconds(0);
    setLastSnap(null);
    setDrag(null);
  };

  /** Where a pointer is, measured in pieces from the top left of the play area. */
  const unitsOf = (event: PointerEvent<HTMLElement>) => {
    const box = area.current?.getBoundingClientRect();
    if (!box || box.width === 0) return { x: 0, y: 0 };

    return {
      x: ((event.clientX - box.left) / box.width) * width,
      y: ((event.clientY - box.top) / box.height) * height,
    };
  };

  const startDrag = (event: PointerEvent<HTMLButtonElement>, piece: Piece) => {
    if (piece.isPlaced) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const pointer = unitsOf(event);
    setDrag({ id: piece.id, offsetX: pointer.x - piece.x, offsetY: pointer.y - piece.y });
    setGame((current) => movePiece(current, piece.id, piece.x, piece.y));
  };

  const continueDrag = (event: PointerEvent<HTMLButtonElement>, piece: Piece) => {
    if (drag?.id !== piece.id) return;
    const pointer = unitsOf(event);
    setGame((current) =>
      movePiece(current, piece.id, pointer.x - drag.offsetX, pointer.y - drag.offsetY)
    );
  };

  const endDrag = (piece: Piece) => {
    if (drag?.id !== piece.id) return;
    setDrag(null);
    setGame((current) => {
      const outcome = dropPiece(current, piece.id);
      if (outcome.snapped) setLastSnap('snap');

      return outcome.state;
    });
  };

  // Keyboard players nudge a piece with the arrow keys. A piece that gets close enough snaps in.
  const nudge = (event: KeyboardEvent<HTMLButtonElement>, piece: Piece) => {
    const step = KEY_MOVES[event.key];
    if (!step || piece.isPlaced) return;
    event.preventDefault();
    setGame((current) => {
      const moved = movePiece(current, piece.id, piece.x + step.x, piece.y + step.y);
      const outcome = dropPiece(moved, piece.id);
      if (outcome.snapped) setLastSnap('snap');

      return outcome.state;
    });
  };

  const hint = () => {
    setGame((current) => placeHint(current, Math.random()).state);
    setLastSnap('hint');
  };

  const placed = placedCount(game);

  const status = isFinished
    ? { text: t('play.jigsaw.done'), tone: 'success' as const }
    : lastSnap === 'hint'
      ? { text: t('play.jigsaw.hinted'), tone: 'neutral' as const }
      : lastSnap === 'snap'
        ? { text: t('play.jigsaw.snapped'), tone: 'success' as const }
        : { text: t('play.jigsaw.prompt'), tone: 'neutral' as const };

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{ label: t('play.jigsaw.time'), neutral: true, score: formatClock(seconds) }}
        middle={t('play.jigsaw.placed', { placed, total: game.pieces.length })}
        you={{
          label: t('play.jigsaw.complete'),
          neutral: true,
          score: `${completionPercent(game)}%`,
        }}
      />

      <div
        aria-label={t('play.jigsaw.boardLabel')}
        className={styles.area}
        data-tray={game.tray}
        ref={area}
        role="group"
        style={{ aspectRatio: `${width} / ${height}` }}
      >
        <div
          aria-hidden
          className={styles.frame}
          style={{
            backgroundImage: `url("${picture}")`,
            height: `${(grid.rows / height) * 100}%`,
            width: `${(grid.columns / width) * 100}%`,
          }}
        />

        {game.pieces.map((piece) => (
          <button
            aria-label={t('play.jigsaw.pieceLabel', {
              column: piece.column + 1,
              row: piece.row + 1,
              state: piece.isPlaced ? t('play.jigsaw.statePlaced') : t('play.jigsaw.stateLoose'),
            })}
            className={`${styles.piece} ${piece.isPlaced ? styles.placed : ''} ${drag?.id === piece.id ? styles.dragging : ''}`}
            disabled={piece.isPlaced}
            key={piece.id}
            onKeyDown={(event) => nudge(event, piece)}
            onPointerCancel={() => endDrag(piece)}
            onPointerDown={(event) => startDrag(event, piece)}
            onPointerMove={(event) => continueDrag(event, piece)}
            onPointerUp={() => endDrag(piece)}
            style={
              {
                backgroundImage: `url("${picture}")`,
                backgroundPosition: `${(piece.column / (grid.columns - 1)) * 100}% ${(piece.row / (grid.rows - 1)) * 100}%`,
                backgroundSize: `${grid.columns * 100}% ${grid.rows * 100}%`,
                height: `${(1 / height) * 100}%`,
                left: `${(piece.x / width) * 100}%`,
                top: `${(piece.y / height) * 100}%`,
                width: `${(1 / width) * 100}%`,
                zIndex: game.pieceOrder.indexOf(piece.id) + 1,
              } as CSSProperties
            }
            type="button"
          />
        ))}
      </div>

      <StatusLine tone={status.tone}>{status.text}</StatusLine>

      <div className={styles.actions}>
        <div
          aria-label={t('play.jigsaw.sourceLabel')}
          className={styles.source}
          role="img"
          style={{ backgroundImage: `url("${picture}")` }}
        />

        <Button disabled={isFinished} onClick={hint} size="sm" variant="secondary">
          {t('play.jigsaw.hint')}
        </Button>

        <Button icon="restart" onClick={restart} size="sm" variant="restart">
          {t('play.jigsaw.restart')}
        </Button>
      </div>

      <p className={layout.hint}>
        {t('play.jigsaw.help', {
          best: bestTime.best === null ? t('play.jigsaw.noBest') : formatClock(bestTime.best),
        })}
      </p>
    </div>
  );
}

Jigsaw.displayName = 'Jigsaw';

export default Jigsaw;
