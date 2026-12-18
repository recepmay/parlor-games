'use client';

import classNames from 'classnames';
import { type CSSProperties, useMemo, useState } from 'react';

import type { GameProps, GameResult } from '@/types/game';

import GameSettings from '@/components/atoms/game-settings/game-settings';
import Icon from '@/components/atoms/icon/icon';
import ScoreBoard from '@/components/atoms/score-board/score-board';
import SegmentedControl from '@/components/atoms/segmented-control/segmented-control';
import StatusLine from '@/components/atoms/status-line/status-line';
import Button from '@/components/molecules/button/button';
import { useT } from '@/libraries/contexts/i18n-context';
import { useGridNavigation } from '@/libraries/hooks/use-grid-navigation';
import { useMatchResult } from '@/libraries/hooks/use-match-result';
import { useStopwatch } from '@/libraries/hooks/use-stopwatch';
import { formatClock } from '@/libraries/utilities/clock';
import layout from '@/styles/layout.module.scss';

import {
  createPuzzle,
  DEFAULT_GRID_SIZE,
  findConflicts,
  findHint,
  GRID_SIZES,
  type GridSize,
  indexOf,
  isSolved,
  type Mark,
  NEXT_MARK,
  type Puzzle,
} from './kings.logic';
import styles from './kings.module.scss';

const emptyMarks = (size: number): Mark[] => Array<Mark>(size * size).fill('empty');

function Kings({ onFinish }: GameProps) {
  const { t } = useT();
  const [gridSize, setGridSize] = useState<GridSize>(DEFAULT_GRID_SIZE);
  const [puzzle, setPuzzle] = useState<Puzzle>(() => createPuzzle(DEFAULT_GRID_SIZE));
  const [marks, setMarks] = useState<Mark[]>(() => emptyMarks(DEFAULT_GRID_SIZE));
  const [hints, setHints] = useState(0);
  const navigation = useGridNavigation(puzzle.size, puzzle.size * puzzle.size);
  const solved = isSolved(marks, puzzle);
  const seconds = useStopwatch(!solved);
  const conflicts = findConflicts(marks, puzzle).cells;
  const kingCount = marks.filter((mark) => mark === 'king').length;

  const result = useMemo<GameResult | null>(
    () =>
      solved
        ? {
            outcome: 'win',
            summary: t('play.kings.summary', { hints, time: formatClock(seconds) }),
          }
        : null,
    [solved, hints, seconds, t]
  );
  useMatchResult(result, onFinish);

  const changeSize = (value: string) => {
    const size = Number(value) as GridSize;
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
      <GameSettings>
        <SegmentedControl
          label={t('play.kings.sizeLabel')}
          onChange={changeSize}
          options={GRID_SIZES.map((size) => ({
            label: t('play.kings.sizeOption', { size }),
            value: String(size),
          }))}
          value={String(gridSize)}
        />
      </GameSettings>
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
              : (puzzle.regions[indexOf(puzzle.size, nextRow, nextColumn)] as number);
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
