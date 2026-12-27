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

import Icon from '@/components/atoms/icon/icon';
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
import { columnOf, rowOf } from '@/libraries/utilities/game/grid';
import layout from '@/styles/layout.module.scss';

import TrackPiece from './components/track-piece';
import {
  countInColumn,
  countInRow,
  createMarks,
  createPuzzle,
  DEFAULT_GRID_SIZE,
  entryCell,
  exitCell,
  findHint,
  GRID_SIZES,
  type GridSize,
  hasCrossings,
  isSolved,
  type Mark,
  nextMark,
  type Puzzle,
  solutionSides,
  trackSides,
  trackTotal,
} from './train-tracks.logic';
import styles from './train-tracks.module.scss';

/** How long after a drag a click on a cell is still the end of that drag, in milliseconds. */
const DRAG_CLICK_WINDOW = 50;

/** One drag across the board: it lays track from a cell without track, or takes it away from a cell with track. */
interface Drag {
  hasMoved: boolean;
  paint: 'empty' | 'track';
  startCell: number;
}

function TrainTracks({ difficulty, onFinish, progress, seed }: GameProps) {
  const { t } = useT();
  const random = useRunRandom(seed);

  const start = useRunStart(progress, () => {
    const puzzle = createPuzzle(DEFAULT_GRID_SIZE, difficulty, random);

    return {
      gridSize: DEFAULT_GRID_SIZE as GridSize,
      hints: 0,
      marks: createMarks(puzzle),
      puzzle,
      seconds: 0,
    };
  });

  const [gridSize, setGridSize] = useState(start.gridSize);
  const [puzzle, setPuzzle] = useState<Puzzle>(start.puzzle);

  const [marks, setMarks] = useState<Mark[]>(start.marks);
  const [hints, setHints] = useState(start.hints);
  const drag = useRef<Drag | null>(null);
  const isDragClick = useRef(false);
  const navigation = useGridNavigation(puzzle.size, puzzle.size * puzzle.size);
  const solved = isSolved(marks, puzzle);
  const seconds = useStopwatch(!solved, start.seconds);

  // A puzzle that others solve too is shown solved at the next visit. Any other one is over then.
  const isWorthKeeping =
    (marks !== start.marks || hints > start.hints) && (!solved || seed !== undefined);

  useKeepRun(progress, isWorthKeeping ? { gridSize, hints, marks, puzzle } : null, seconds);
  const givens = useMemo(() => new Set(puzzle.givens), [puzzle.givens]);
  const trackCount = marks.filter((mark) => mark === 'track').length;

  usePuzzleResult({
    gridSize,
    isAssisted: hints > 0,
    isSolved: solved,
    onFinish,
    seconds,
    sizeStep: GRID_SIZES.indexOf(gridSize),
    summary: t('play.trainTracks.summary', { hints, time: formatClock(seconds) }),
  });

  const startPuzzle = (size: GridSize) => {
    const next = createPuzzle(size, difficulty);
    setGridSize(size);
    setPuzzle(next);
    setMarks(createMarks(next));
    setHints(0);
  };

  const setMark = (cell: number, mark: Mark) => {
    setMarks((current) => current.map((existing, index) => (index === cell ? mark : existing)));
  };

  /** Dragging lays track on empty and crossed cells, or clears track, but never touches the other kind. */
  const paintCell = (cell: number, paint: Drag['paint']) => {
    if (givens.has(cell)) return;
    setMarks((current) => {
      const existing = current[cell];
      const isChange = paint === 'track' ? existing !== 'track' : existing === 'track';

      return isChange ? current.map((mark, index) => (index === cell ? paint : mark)) : current;
    });
  };

  const cellFromPointer = (event: ReactPointerEvent): null | number => {
    const element = document.elementFromPoint(event.clientX, event.clientY);
    const cell = element?.closest<HTMLElement>('[data-cell]')?.dataset.cell;

    return cell === undefined ? null : Number(cell);
  };

  const handlePointerDown = (event: ReactPointerEvent) => {
    isDragClick.current = false;
    const cell = cellFromPointer(event);
    if (solved || cell === null || givens.has(cell)) return;
    drag.current = {
      hasMoved: false,
      paint: marks[cell] === 'track' ? 'empty' : 'track',
      startCell: cell,
    };
  };

  const handlePointerMove = (event: ReactPointerEvent) => {
    const current = drag.current;
    const cell = cellFromPointer(event);
    if (!current || cell === null || (!current.hasMoved && cell === current.startCell)) return;
    if (!current.hasMoved) paintCell(current.startCell, current.paint);
    current.hasMoved = true;
    paintCell(cell, current.paint);
  };

  const handlePointerEnd = () => {
    if (drag.current?.hasMoved) {
      isDragClick.current = true;
      window.setTimeout(() => {
        isDragClick.current = false;
      }, DRAG_CLICK_WINDOW);
    }

    drag.current = null;
  };

  /** A tap or a key press: empty, then track, then a cross, then empty again. */
  const pressCell = (cell: number) => {
    if (solved || givens.has(cell)) return;
    setMark(cell, nextMark(marks[cell] ?? 'empty'));
  };

  const showHint = () => {
    const wanted = findHint(marks, puzzle);
    if (!wanted || solved) return;
    setMark(wanted.cell, wanted.mark);
    setHints((current) => current + 1);
  };

  const describeCell = (cell: number): string => {
    const mark = marks[cell] ?? 'empty';
    const state = t(`play.trainTracks.state.${mark}`);

    const place =
      cell === entryCell(puzzle)
        ? t('play.trainTracks.entrance')
        : cell === exitCell(puzzle)
          ? t('play.trainTracks.exit')
          : '';

    return t('play.trainTracks.cell', {
      column: columnOf(puzzle.size, cell) + 1,
      fixed: givens.has(cell) ? t('play.trainTracks.fixed') : '',
      place,
      row: rowOf(puzzle.size, cell) + 1,
      state,
    });
  };

  const status = solved
    ? { text: t('play.trainTracks.solved'), tone: 'you' as const }
    : { text: t('play.trainTracks.prompt'), tone: 'neutral' as const };

  const clueState = (placed: number, clue: number) =>
    placed === clue ? styles.met : placed > clue ? styles.over : undefined;

  return (
    <div className={layout.stack}>
      {/* A puzzle that others solve too has one size. */}
      {seed === undefined && (
        <GridSizePicker onChange={startPuzzle} size={gridSize} sizes={GRID_SIZES} />
      )}

      <ScoreBoard
        cpu={{ label: t('play.trainTracks.time'), neutral: true, score: formatClock(seconds) }}
        you={{
          label: t('play.trainTracks.track'),
          score: `${trackCount}/${trackTotal(puzzle)}`,
        }}
      />

      <div
        aria-label={t('play.trainTracks.boardLabel')}
        className={styles.board}
        onPointerCancel={handlePointerEnd}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        role="group"
        style={{ '--size': puzzle.size } as CSSProperties}
      >
        {puzzle.columnClues.map((clue, column) => {
          const placed = countInColumn(marks, puzzle.size, column);

          return (
            <span
              aria-label={t('play.trainTracks.columnClue', { clue, column: column + 1, placed })}
              className={classNames(styles.clue, clueState(placed, clue))}
              key={`column-${column}`}
              role="img"
              style={{ gridColumn: column + 3, gridRow: 1 }}
            >
              {clue}
            </span>
          );
        })}

        {puzzle.rowClues.map((clue, row) => {
          const placed = countInRow(marks, puzzle.size, row);

          return (
            <span
              aria-label={t('play.trainTracks.rowClue', { clue, placed, row: row + 1 })}
              className={classNames(styles.clue, clueState(placed, clue))}
              key={`row-${row}`}
              role="img"
              style={{ gridColumn: 1, gridRow: row + 2 }}
            >
              {clue}
            </span>
          );
        })}

        <span
          aria-hidden="true"
          className={styles.gate}
          style={{ gridColumn: 2, gridRow: puzzle.entryRow + 2 }}
        >
          <Icon name="next" />
        </span>

        <span
          aria-hidden="true"
          className={styles.gate}
          style={{ gridColumn: puzzle.size + 3, gridRow: puzzle.exitRow + 2 }}
        >
          <Icon name="next" />
        </span>

        {marks.map((mark, cell) => {
          // A piece that starts on the board keeps its own shape, even before its neighbours are laid.
          const sides = givens.has(cell)
            ? solutionSides(puzzle, cell)
            : mark === 'track'
              ? trackSides(marks, puzzle, cell)
              : [];

          const isWrong =
            mark === 'track' &&
            (sides.length === 3 ||
              (sides.length === 4 && !hasCrossings(puzzle)) ||
              countInRow(marks, puzzle.size, rowOf(puzzle.size, cell)) >
                (puzzle.rowClues[rowOf(puzzle.size, cell)] ?? 0) ||
              countInColumn(marks, puzzle.size, columnOf(puzzle.size, cell)) >
                (puzzle.columnClues[columnOf(puzzle.size, cell)] ?? 0));

          return (
            <button
              {...navigation.cellProps(cell)}
              aria-disabled={givens.has(cell) || solved}
              aria-label={describeCell(cell)}
              className={classNames(styles.cell, givens.has(cell) && styles.given)}
              data-cell={cell}
              key={cell}
              onClick={() => {
                if (isDragClick.current) {
                  isDragClick.current = false;

                  return;
                }

                pressCell(cell);
              }}
              style={{
                gridColumn: columnOf(puzzle.size, cell) + 3,
                gridRow: rowOf(puzzle.size, cell) + 2,
              }}
              type="button"
            >
              {mark === 'track' ? <TrackPiece isWrong={isWrong} sides={sides} /> : null}

              {mark === 'cross' ? <Icon className={styles.cross} name="close" /> : null}
            </button>
          );
        })}
      </div>

      <div className={layout.center}>
        <Button disabled={solved} icon="hint" onClick={showHint} size="sm" variant="secondary">
          {t('play.trainTracks.hint')}
        </Button>
      </div>

      <StatusLine tone={status.tone}>{status.text}</StatusLine>
    </div>
  );
}

TrainTracks.displayName = 'TrainTracks';

export default TrainTracks;
