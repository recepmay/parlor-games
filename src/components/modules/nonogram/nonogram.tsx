'use client';

import classNames from 'classnames';
import { useEffect, useMemo, useRef, useState } from 'react';

import type { GameProps } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import Button from '@/components/molecules/button/button';
import { useT } from '@/libraries/contexts/i18n-context';
import { useLater } from '@/libraries/hooks/browser/use-later';
import { useKeepRun, useRunStart } from '@/libraries/hooks/game/use-kept-run';
import { useStopwatch } from '@/libraries/hooks/game/use-stopwatch';
import { formatClock } from '@/libraries/utilities/game/clock';
import layout from '@/styles/layout.module.scss';

import {
  CELL_EMPTY,
  CELL_FILLED,
  CELL_MARKED,
  type CellState,
  cluesFor,
  columnOf,
  createPicture,
  cycleCell,
  filledCells,
  lineMatches,
  matchesClues,
  rowOf,
  SETUPS,
  type Tool,
} from './nonogram.logic';
import styles from './nonogram.module.scss';

const FINISH_DELAY_MS = 600;
const BLOCK_SIZE = 5;

const ARROW_STEPS: Record<string, [number, number]> = {
  ArrowDown: [1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
  ArrowUp: [-1, 0],
};

interface RowGroupProps {
  children: React.ReactNode;
  clue: number[];
  clueLabel: string;
  isSatisfied: boolean;
}

function Nonogram({ difficulty, onFinish, progress }: GameProps) {
  const { t } = useT();
  const later = useLater();
  const { size } = SETUPS[difficulty];

  const start = useRunStart(progress, () => ({
    cells: Array<CellState>(size * size).fill(CELL_EMPTY),
    picture: createPicture(size),
    seconds: 0,
  }));

  const { picture } = start;
  const clues = useMemo(() => cluesFor(picture, size), [picture, size]);
  const [cells, setCells] = useState<CellState[]>(start.cells);
  const [tool, setTool] = useState<Tool>('fill');
  const [started, setStarted] = useState(false);
  const cellRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const filled = useMemo(() => filledCells(cells), [cells]);
  const solved = matchesClues(filled, size, clues);
  const seconds = useStopwatch(started && !solved, start.seconds);
  useKeepRun(progress, cells !== start.cells && !solved ? { cells, picture } : null, seconds);
  const filledCount = filled.filter(Boolean).length;
  const targetCount = picture.filter(Boolean).length;

  useEffect(() => {
    if (!solved) return;

    return later(
      () =>
        onFinish({
          outcome: 'win',
          seconds,
          summary: t('play.nonogram.summary', { size, time: formatClock(seconds) }),
        }),
      FINISH_DELAY_MS
    );
  }, [solved, size, seconds, onFinish, later, t]);

  const setCell = (index: number, next: (state: CellState) => CellState) => {
    if (solved) return;
    setStarted(true);
    setCells((current) =>
      current.map((state, cellIndex) => (cellIndex === index ? next(state) : state))
    );
  };

  const moveFocus = (index: number, key: string) => {
    const step = ARROW_STEPS[key];
    if (!step) return;
    const row = Math.min(size - 1, Math.max(0, Math.floor(index / size) + step[0]));
    const column = Math.min(size - 1, Math.max(0, (index % size) + step[1]));
    cellRefs.current[row * size + column]?.focus();
  };

  const describeCell = (index: number) => {
    const state = cells[index];

    return t('play.nonogram.cell', {
      column: (index % size) + 1,
      row: Math.floor(index / size) + 1,
      state:
        state === CELL_FILLED
          ? t('play.nonogram.filled')
          : state === CELL_MARKED
            ? t('play.nonogram.marked')
            : t('play.nonogram.empty'),
    });
  };

  const status = solved
    ? { text: t('play.nonogram.solved'), tone: 'you' as const }
    : { text: t('play.nonogram.prompt'), tone: 'neutral' as const };

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{ label: t('play.nonogram.time'), neutral: true, score: formatClock(seconds) }}
        middle={t('play.nonogram.size', { size })}
        you={{
          label: t('play.nonogram.filled'),
          score: `${filledCount} / ${targetCount}`,
        }}
      />

      <div
        aria-label={t('play.nonogram.boardLabel')}
        className={styles.board}
        role="group"
        style={{ '--size': size } as React.CSSProperties}
      >
        <span aria-hidden="true" />

        {clues.columns.map((clue, column) => (
          <span
            aria-label={t('play.nonogram.columnClue', {
              clue: clue.join(', '),
              column: column + 1,
            })}
            className={classNames(
              styles.clue,
              styles.columnClue,
              lineMatches(columnOf(filled, size, column), clue) && styles.satisfied
            )}
            key={column}
            role="img"
          >
            {clue.map((value, position) => (
              <span aria-hidden="true" key={position}>
                {value}
              </span>
            ))}
          </span>
        ))}

        {clues.rows.map((clue, row) => (
          <RowGroup
            clue={clue}
            clueLabel={t('play.nonogram.rowClue', { clue: clue.join(', '), row: row + 1 })}
            isSatisfied={lineMatches(rowOf(filled, size, row), clue)}
            key={row}
          >
            {Array.from({ length: size }, (_, column) => {
              const index = row * size + column;
              const state = cells[index];

              return (
                <button
                  aria-label={describeCell(index)}
                  className={classNames(
                    styles.cell,
                    state === CELL_FILLED && styles.filled,
                    state === CELL_MARKED && styles.marked,
                    size > BLOCK_SIZE &&
                      column % BLOCK_SIZE === BLOCK_SIZE - 1 &&
                      column !== size - 1 &&
                      styles.blockRight,
                    size > BLOCK_SIZE &&
                      row % BLOCK_SIZE === BLOCK_SIZE - 1 &&
                      row !== size - 1 &&
                      styles.blockBottom
                  )}
                  disabled={solved}
                  key={column}
                  onClick={() => setCell(index, (current) => cycleCell(current, tool))}
                  onContextMenu={(event) => {
                    event.preventDefault();
                    setCell(index, (current) => cycleCell(current, 'mark'));
                  }}
                  onKeyDown={(event) => {
                    if (event.key in ARROW_STEPS) {
                      event.preventDefault();
                      moveFocus(index, event.key);
                    } else if (event.key.toLowerCase() === 'x') {
                      setCell(index, (current) => cycleCell(current, 'mark'));
                    } else if (event.key.toLowerCase() === 'f') {
                      setCell(index, (current) => cycleCell(current, 'fill'));
                    }
                  }}
                  ref={(element) => {
                    cellRefs.current[index] = element;
                  }}
                  type="button"
                >
                  <span aria-hidden="true">{state === CELL_MARKED ? '×' : ''}</span>
                </button>
              );
            })}
          </RowGroup>
        ))}
      </div>

      <div className={layout.center}>
        <Button
          aria-pressed={tool === 'fill'}
          disabled={solved}
          onClick={() => setTool('fill')}
          size="sm"
          variant={tool === 'fill' ? 'primary' : 'secondary'}
        >
          {t('play.nonogram.toolFill')}
        </Button>

        <Button
          aria-pressed={tool === 'mark'}
          disabled={solved}
          onClick={() => setTool('mark')}
          size="sm"
          variant={tool === 'mark' ? 'primary' : 'secondary'}
        >
          {t('play.nonogram.toolMark')}
        </Button>

        <Button
          disabled={solved}
          icon="restart"
          onClick={() => setCells(Array<CellState>(size * size).fill(CELL_EMPTY))}
          size="sm"
          variant="secondary"
        >
          {t('play.nonogram.reset')}
        </Button>
      </div>

      <p className={classNames(layout.hint, layout.keyboardHint)}>{t('play.nonogram.keys')}</p>

      <StatusLine tone={status.tone}>{status.text}</StatusLine>
    </div>
  );
}

/** A row's clue followed by its cells. They sit directly in the board's grid. */
function RowGroup({ children, clue, clueLabel, isSatisfied }: RowGroupProps) {
  return (
    <>
      <span
        aria-label={clueLabel}
        className={classNames(styles.clue, styles.rowClue, isSatisfied && styles.satisfied)}
        role="img"
      >
        {clue.map((value, position) => (
          <span aria-hidden="true" key={position}>
            {value}
          </span>
        ))}
      </span>

      {children}
    </>
  );
}

RowGroup.displayName = 'RowGroup';
Nonogram.displayName = 'Nonogram';

export default Nonogram;
