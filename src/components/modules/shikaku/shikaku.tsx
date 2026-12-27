'use client';

import classNames from 'classnames';
import {
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  useMemo,
  useRef,
  useState,
} from 'react';

import type { GameProps } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import Button from '@/components/molecules/button/button';
import GridSizePicker from '@/components/molecules/grid-size-picker/grid-size-picker';
import { useT } from '@/libraries/contexts/i18n-context';
import { useGridNavigation } from '@/libraries/hooks/game/use-grid-navigation';
import { useKeepRun, useRunStart } from '@/libraries/hooks/game/use-kept-run';
import { usePuzzleResult } from '@/libraries/hooks/game/use-puzzle-result';
import { useRunRandom } from '@/libraries/hooks/game/use-run-random';
import { useStopwatch } from '@/libraries/hooks/game/use-stopwatch';
import { formatClock } from '@/libraries/utilities/game/clock';
import layout from '@/styles/layout.module.scss';

import {
  areaOf,
  assignColors,
  createPuzzle,
  DEFAULT_GRID_SIZE,
  findHint,
  GRID_SIZES,
  type GridSize,
  isRectRight,
  isSolved,
  placeRect,
  type Puzzle,
  type Rect,
  rectAt,
  rectBetween,
} from './shikaku.logic';
import styles from './shikaku.module.scss';

/** How many pastel colors the rectangles cycle through. */
const COLOR_COUNT = 12;

function Shikaku({ difficulty, onFinish, progress, seed }: GameProps) {
  const { t } = useT();
  const random = useRunRandom(seed);

  const start = useRunStart(progress, () => {
    const puzzle = createPuzzle(DEFAULT_GRID_SIZE, difficulty, random);

    return {
      gridSize: DEFAULT_GRID_SIZE as GridSize,
      hints: 0,
      puzzle,
      rects: [] as Rect[],
      seconds: 0,
    };
  });

  const [gridSize, setGridSize] = useState(start.gridSize);
  const [puzzle, setPuzzle] = useState<Puzzle>(start.puzzle);

  const [rects, setRects] = useState<Rect[]>(start.rects);
  const [anchor, setAnchor] = useState<null | number>(null);
  const [dragFrom, setDragFrom] = useState<null | number>(null);
  const [dragTo, setDragTo] = useState<null | number>(null);
  const [hints, setHints] = useState(start.hints);
  const isDragClick = useRef(false);
  const navigation = useGridNavigation(puzzle.size, puzzle.size * puzzle.size);
  const solved = isSolved(rects, puzzle);
  const seconds = useStopwatch(!solved, start.seconds);

  // A puzzle that others solve too is shown solved at the next visit. Any other one is over then.
  const isWorthKeeping =
    (rects !== start.rects || hints > start.hints) && (!solved || seed !== undefined);

  useKeepRun(progress, isWorthKeeping ? { gridSize, hints, puzzle, rects } : null, seconds);
  const rightCount = rects.filter((rect) => isRectRight(rect, puzzle)).length;

  usePuzzleResult({
    gridSize,
    isAssisted: hints > 0,
    isSolved: solved,
    onFinish,
    seconds,
    sizeStep: GRID_SIZES.indexOf(gridSize),
    summary: t('play.shikaku.summary', { hints, time: formatClock(seconds) }),
  });

  const preview = useMemo(() => {
    const start = dragFrom ?? anchor;

    return start !== null && dragTo !== null ? rectBetween(puzzle.size, start, dragTo) : null;
  }, [anchor, dragFrom, dragTo, puzzle.size]);

  const startPuzzle = (size: GridSize) => {
    setGridSize(size);
    setPuzzle(createPuzzle(size, difficulty));
    setRects([]);
    setAnchor(null);
    setHints(0);
  };

  const addRect = (first: number, second: number) => {
    setRects((current) => placeRect(current, rectBetween(puzzle.size, first, second), puzzle.size));
    setAnchor(null);
  };

  /** A tap or a key press: the first one starts a rectangle and the second one finishes it. */
  const pressCell = (cell: number) => {
    if (solved) return;

    if (anchor === null) {
      const existing = rectAt(rects, puzzle.size, cell);
      if (existing) setRects((current) => current.filter((rect) => rect !== existing));
      else setAnchor(cell);

      return;
    }

    if (anchor === cell) setAnchor(null);
    else addRect(anchor, cell);
  };

  const cellFromPointer = (event: ReactPointerEvent): null | number => {
    const element = document.elementFromPoint(event.clientX, event.clientY);
    const cell = element?.closest<HTMLElement>('[data-cell]')?.dataset.cell;

    return cell === undefined ? null : Number(cell);
  };

  const handlePointerDown = (event: ReactPointerEvent) => {
    isDragClick.current = false;
    const cell = cellFromPointer(event);
    if (solved || cell === null || rectAt(rects, puzzle.size, cell)) return;
    setDragFrom(cell);
    setDragTo(cell);
  };

  const handlePointerMove = (event: ReactPointerEvent) => {
    if (dragFrom === null) return;
    setDragTo(cellFromPointer(event) ?? dragTo);
  };

  const handlePointerEnd = (event: ReactPointerEvent) => {
    if (dragFrom === null) return;
    const end = cellFromPointer(event) ?? dragTo;

    if (end !== null && end !== dragFrom) {
      isDragClick.current = true;
      addRect(dragFrom, end);
    }

    setDragFrom(null);
    setDragTo(null);
  };

  const showHint = () => {
    const wanted = findHint(rects, puzzle);
    if (!wanted || solved) return;
    setRects((current) => placeRect(current, wanted, puzzle.size));
    setHints((current) => current + 1);
    setAnchor(null);
  };

  const describeCell = (cell: number): string => {
    const clue = puzzle.clues[cell];
    const rect = rectAt(rects, puzzle.size, cell);

    const state = rect
      ? t(isRectRight(rect, puzzle) ? 'play.shikaku.cellRight' : 'play.shikaku.cellWrong', {
          area: areaOf(rect),
        })
      : cell === anchor
        ? t('play.shikaku.cellCorner')
        : t('play.shikaku.cellFree');

    return t('play.shikaku.cell', {
      clue: clue === undefined ? t('play.shikaku.noClue') : t('play.shikaku.clue', { clue }),
      column: (cell % puzzle.size) + 1,
      row: Math.floor(cell / puzzle.size) + 1,
      state,
    });
  };

  const rectColors = useMemo(() => assignColors(rects, COLOR_COUNT), [rects]);
  const colorOf = (rect: Rect): number => rectColors[rects.indexOf(rect)] ?? 0;

  const previewCells = useMemo(() => {
    const covered = new Set<number>();
    if (!preview) return covered;

    for (let row = preview.top; row < preview.top + preview.height; row++) {
      for (let column = preview.left; column < preview.left + preview.width; column++) {
        covered.add(row * puzzle.size + column);
      }
    }

    return covered;
  }, [preview, puzzle.size]);

  const status = solved
    ? { text: t('play.shikaku.solved'), tone: 'you' as const }
    : {
        text: anchor === null ? t('play.shikaku.prompt') : t('play.shikaku.chooseCorner'),
        tone: 'neutral' as const,
      };

  return (
    <div className={layout.stack}>
      {/* A puzzle that others solve too has one size. */}
      {seed === undefined && (
        <GridSizePicker onChange={startPuzzle} size={gridSize} sizes={GRID_SIZES} />
      )}

      <ScoreBoard
        cpu={{ label: t('play.shikaku.time'), neutral: true, score: formatClock(seconds) }}
        you={{
          label: t('play.shikaku.done'),
          score: `${rightCount}/${puzzle.solution.length}`,
        }}
      />

      <div
        aria-label={t('play.shikaku.boardLabel')}
        className={styles.board}
        onPointerCancel={handlePointerEnd}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        role="group"
        style={{ '--size': puzzle.size } as CSSProperties}
      >
        {Array.from({ length: puzzle.size * puzzle.size }, (_, cell) => {
          const rect = rectAt(rects, puzzle.size, cell);
          const clue = puzzle.clues[cell];

          return (
            <button
              {...navigation.cellProps(cell)}
              aria-label={describeCell(cell)}
              className={classNames(
                styles.cell,
                rect && styles.covered,
                rect && styles[`color${colorOf(rect)}`],
                rect && !isRectRight(rect, puzzle) && styles.wrong,
                cell === anchor && styles.anchor,
                previewCells.has(cell) && styles.preview
              )}
              data-cell={cell}
              key={cell}
              onClick={() => {
                if (isDragClick.current) {
                  isDragClick.current = false;

                  return;
                }

                pressCell(cell);
              }}
              type="button"
            >
              {clue === undefined ? null : <span aria-hidden="true">{clue}</span>}
            </button>
          );
        })}
      </div>

      <div className={layout.center}>
        <Button disabled={solved} icon="hint" onClick={showHint} size="sm" variant="secondary">
          {t('play.shikaku.hint')}
        </Button>
      </div>

      <StatusLine tone={status.tone}>{status.text}</StatusLine>
    </div>
  );
}

Shikaku.displayName = 'Shikaku';

export default Shikaku;
