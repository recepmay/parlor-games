'use client';

import classNames from 'classnames';
import { type CSSProperties, useState } from 'react';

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
import { cellAt } from '@/libraries/utilities/game/grid';
import layout from '@/styles/layout.module.scss';

import {
  createPuzzle,
  DEFAULT_GRID_SIZE,
  findConflicts,
  findHint,
  GRID_SIZES,
  type GridSize,
  isSolved,
  type Mark,
  NEXT_MARK,
  type Puzzle,
} from './kings.logic';
import styles from './kings.module.scss';

const emptyMarks = (size: number): Mark[] => Array<Mark>(size * size).fill('empty');

function Kings({ onFinish, progress, seed }: GameProps) {
  const { t } = useT();
  const random = useRunRandom(seed);

  const start = useRunStart(progress, () => {
    const puzzle = createPuzzle(DEFAULT_GRID_SIZE, random);

    return {
      gridSize: DEFAULT_GRID_SIZE as GridSize,
      hints: 0,
      marks: emptyMarks(DEFAULT_GRID_SIZE),
      puzzle,
      seconds: 0,
    };
  });

  const [gridSize, setGridSize] = useState(start.gridSize);
  const [puzzle, setPuzzle] = useState<Puzzle>(start.puzzle);
  const [marks, setMarks] = useState<Mark[]>(start.marks);
  const [hints, setHints] = useState(start.hints);
  const navigation = useGridNavigation(puzzle.size, puzzle.size * puzzle.size);
  const solved = isSolved(marks, puzzle);
  const seconds = useStopwatch(!solved, start.seconds);

  // A puzzle that others solve too is shown solved at the next visit. Any other one is over then.
  const isWorthKeeping =
    (marks !== start.marks || hints > start.hints) && (!solved || seed !== undefined);

  useKeepRun(progress, isWorthKeeping ? { gridSize, hints, marks, puzzle } : null, seconds);
  const conflicts = findConflicts(marks, puzzle).cells;
  const kingCount = marks.filter((mark) => mark === 'king').length;

  usePuzzleResult({
    gridSize,
    isAssisted: hints > 0,
    isSolved: solved,
    onFinish,
    seconds,
    sizeStep: GRID_SIZES.indexOf(gridSize),
    summary: t('play.kings.summary', { hints, time: formatClock(seconds) }),
  });

  const startPuzzle = (size: GridSize) => {
    setGridSize(size);
    setPuzzle(createPuzzle(size));
    setMarks(emptyMarks(size));
    setHints(0);
  };

  const pressCell = (cell: number) => {
    if (solved) return;
    setMarks((current) => current.map((mark, index) => (index === cell ? NEXT_MARK[mark] : mark)));
  };

  const showHint = () => {
    const cell = findHint(marks, puzzle);
    if (cell === null || solved) return;
    setMarks((current) => current.map((mark, index) => (index === cell ? 'king' : mark)));
    setHints((current) => current + 1);
  };

  const describeCell = (cell: number): string => {
    const mark = marks[cell] as Mark;

    return t('play.kings.cell', {
      column: (cell % puzzle.size) + 1,
      region: (puzzle.regions[cell] as number) + 1,
      row: Math.floor(cell / puzzle.size) + 1,
      state: t(`play.kings.state.${mark}`),
    });
  };

  const status = solved
    ? { text: t('play.kings.solved'), tone: 'you' as const }
    : conflicts.size > 0
      ? { text: t('play.kings.conflict'), tone: 'cpu' as const }
      : { text: t('play.kings.prompt'), tone: 'neutral' as const };

  return (
    <div className={layout.stack}>
      {/* A puzzle that others solve too has one size. */}
      {seed === undefined && (
        <GridSizePicker onChange={startPuzzle} size={gridSize} sizes={GRID_SIZES} />
      )}

      <ScoreBoard
        cpu={{ label: t('play.kings.time'), neutral: true, score: formatClock(seconds) }}
        you={{ label: t('play.kings.placed'), score: `${kingCount}/${puzzle.size}` }}
      />

      <div
        aria-label={t('play.kings.boardLabel')}
        className={styles.board}
        role="group"
        style={{ '--size': puzzle.size } as CSSProperties}
      >
        {puzzle.regions.map((region, cell) => {
          const row = Math.floor(cell / puzzle.size);
          const column = cell % puzzle.size;
          const mark = marks[cell] as Mark;

          const regionAt = (nextRow: number, nextColumn: number) =>
            nextRow < 0 || nextRow >= puzzle.size || nextColumn < 0 || nextColumn >= puzzle.size
              ? -1
              : (puzzle.regions[cellAt(puzzle.size, nextRow, nextColumn)] as number);

          return (
            <button
              {...navigation.cellProps(cell)}
              aria-label={describeCell(cell)}
              className={classNames(
                styles.cell,
                styles[`region${region}`],
                regionAt(row - 1, column) !== region && styles.edgeTop,
                regionAt(row + 1, column) !== region && styles.edgeBottom,
                regionAt(row, column - 1) !== region && styles.edgeLeft,
                regionAt(row, column + 1) !== region && styles.edgeRight,
                conflicts.has(cell) && styles.conflict
              )}
              key={cell}
              onClick={() => pressCell(cell)}
              type="button"
            >
              {mark === 'king' ? <Icon name="crown" size={22} /> : null}

              {mark === 'note' ? <span aria-hidden="true" className={styles.note} /> : null}
            </button>
          );
        })}
      </div>

      <div className={layout.center}>
        <Button disabled={solved} icon="hint" onClick={showHint} size="sm" variant="secondary">
          {t('play.kings.hint')}
        </Button>
      </div>

      <StatusLine tone={status.tone}>{status.text}</StatusLine>
    </div>
  );
}

Kings.displayName = 'Kings';

export default Kings;
