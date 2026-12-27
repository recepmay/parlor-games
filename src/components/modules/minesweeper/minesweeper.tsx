'use client';

import classNames from 'classnames';
import { useState } from 'react';

import type { GameProps } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import { useT } from '@/libraries/contexts/i18n-context';
import { useLongPress } from '@/libraries/hooks/browser/use-long-press';
import { useGridNavigation } from '@/libraries/hooks/game/use-grid-navigation';
import { useKeepRun, useRunStart } from '@/libraries/hooks/game/use-kept-run';
import { useStopwatch } from '@/libraries/hooks/game/use-stopwatch';
import { formatClock } from '@/libraries/utilities/game/clock';
import layout from '@/styles/layout.module.scss';

import {
  emptyField,
  type Field,
  flagsLeft,
  hitMine,
  isCleared,
  placeMines,
  reveal,
  revealAround,
  SETUPS,
  toggleFlag,
} from './minesweeper.logic';
import styles from './minesweeper.module.scss';

function Minesweeper({ difficulty, onFinish, progress }: GameProps) {
  const { t } = useT();
  const setup = SETUPS[difficulty];

  const start = useRunStart(progress, () => ({
    field: emptyField(setup),
    isStarted: false,
    seconds: 0,
  }));

  const [field, setField] = useState<Field>(start.field);
  const [started, setStarted] = useState(start.isStarted);
  const [done, setDone] = useState<'lost' | 'won' | null>(null);
  const [flagMode, setFlagMode] = useState(false);
  // A field that was kept before there was a clock has no time.
  const seconds = useStopwatch(started && !done, start.seconds ?? 0);
  useKeepRun(progress, started && !done ? { field, isStarted: true } : null, seconds);
  const navigation = useGridNavigation(setup.columns, setup.columns * setup.rows);

  const show = (next: Field) => {
    setField(next);

    if (hitMine(next)) {
      setDone('lost');
      onFinish({ outcome: 'lose', summary: t('play.minesweeper.boom') });
    } else if (isCleared(next)) {
      setDone('won');

      onFinish({
        outcome: 'win',
        seconds,
        summary: t('play.minesweeper.cleared', { time: formatClock(seconds) }),
      });
    }
  };

  const open = (row: number, column: number) => {
    if (done) return;
    const cell = field[row]?.[column];
    if (!cell) return;

    if (cell.revealed) {
      const next = revealAround(field, row, column);
      if (next !== field) show(next);

      return;
    }

    if (flagMode || (cell.flagged && started)) {
      if (started) setField(toggleFlag(field, row, column));

      return;
    }

    const base = started ? field : placeMines(setup, row, column);
    setStarted(true);
    show(reveal(base, row, column));
  };

  const flag = ({ column, row }: { column: number; row: number }) => {
    if (done || !started) return;
    setField(toggleFlag(field, row, column));
  };

  const longPress = useLongPress(flag);

  const stateOf = (cell: Field[number][number]) => {
    if (cell.revealed) {
      if (cell.mine) return t('play.minesweeper.state.mine');

      return cell.adjacent > 0
        ? t('play.minesweeper.state.near', { count: cell.adjacent })
        : t('play.minesweeper.state.open');
    }

    if (cell.flagged) return t('play.minesweeper.state.flag');

    return t(`play.minesweeper.state.${done === 'lost' && cell.mine ? 'mine' : 'closed'}`);
  };

  const symbolOf = (cell: Field[number][number]) => {
    if (cell.revealed) return cell.mine ? '✹' : cell.adjacent > 0 ? String(cell.adjacent) : '';
    if (cell.flagged) return '⚑';

    return done === 'lost' && cell.mine ? '✹' : '';
  };

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{ label: t('play.minesweeper.mines'), neutral: true, score: setup.mines }}
        middle={t('play.minesweeper.flagsLeft', { count: flagsLeft(field, setup) })}
        you={{ label: t('play.minesweeper.time'), score: formatClock(seconds) }}
      />

      <div
        aria-label={t('play.minesweeper.boardLabel')}
        className={styles.board}
        role="group"
        style={{ '--columns': setup.columns } as React.CSSProperties}
      >
        {field.map((cells, row) =>
          cells.map((cell, column) => {
            const cellProps = navigation.cellProps(row * setup.columns + column);

            return (
              <button
                {...cellProps}
                {...longPress({ column, row })}
                aria-label={t('play.minesweeper.cell', {
                  column: column + 1,
                  row: row + 1,
                  state: stateOf(cell),
                })}
                className={classNames(
                  styles.cell,
                  cell.revealed && styles.open,
                  cell.revealed && cell.mine && styles.mine,
                  cell.revealed && styles[`near${cell.adjacent}`]
                )}
                key={`${row}-${column}`}
                onClick={() => open(row, column)}
                onKeyDown={(event) => {
                  cellProps.onKeyDown(event);
                  if (event.key.toLowerCase() !== 'f' || event.ctrlKey || event.metaKey) return;
                  event.preventDefault();
                  flag({ column, row });
                }}
                type="button"
              >
                <span aria-hidden="true">{symbolOf(cell)}</span>
              </button>
            );
          })
        )}
      </div>

      <label className={styles.toggle}>
        <input
          checked={flagMode}
          onChange={(event) => setFlagMode(event.target.checked)}
          type="checkbox"
        />

        {t('play.minesweeper.flagMode')}
      </label>

      <p className={classNames(layout.hint, layout.keyboardHint)}>{t('play.minesweeper.keys')}</p>

      <StatusLine>{t('play.minesweeper.hint')}</StatusLine>
    </div>
  );
}

Minesweeper.displayName = 'Minesweeper';

export default Minesweeper;
