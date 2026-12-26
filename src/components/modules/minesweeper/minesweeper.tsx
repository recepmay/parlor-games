'use client';

import classNames from 'classnames';
import { useState } from 'react';

import type { GameProps } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import { useT } from '@/libraries/contexts/i18n-context';
import { useKeepRun, useRunStart } from '@/libraries/hooks/game/use-kept-run';
import layout from '@/styles/layout.module.scss';

import {
  emptyField,
  type Field,
  flagsLeft,
  hitMine,
  isCleared,
  placeMines,
  reveal,
  SETUPS,
  toggleFlag,
} from './minesweeper.logic';
import styles from './minesweeper.module.scss';

function Minesweeper({ difficulty, onFinish, progress }: GameProps) {
  const { t } = useT();
  const setup = SETUPS[difficulty];
  const start = useRunStart(progress, () => ({ field: emptyField(setup), isStarted: false }));
  const [field, setField] = useState<Field>(start.field);
  const [started, setStarted] = useState(start.isStarted);
  const [done, setDone] = useState<'lost' | 'won' | null>(null);
  const [flagMode, setFlagMode] = useState(false);
  useKeepRun(progress, started && !done ? { field, isStarted: true } : null);

  const open = (row: number, column: number) => {
    if (done) return;
    const cell = field[row]?.[column];
    if (!cell || cell.revealed) return;

    if (flagMode || (cell.flagged && started)) {
      if (started) setField(toggleFlag(field, row, column));

      return;
    }

    const base = started ? field : placeMines(setup, row, column);
    setStarted(true);
    const next = reveal(base, row, column);
    setField(next);

    if (hitMine(next)) {
      setDone('lost');
      onFinish({ outcome: 'lose', summary: t('play.minesweeper.boom') });
    } else if (isCleared(next)) {
      setDone('won');
      onFinish({ outcome: 'win', summary: t('play.minesweeper.cleared') });
    }
  };

  const flag = (row: number, column: number) => {
    if (done || !started) return;
    setField(toggleFlag(field, row, column));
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
        you={{ label: t('common.you'), score: field.flat().filter((cell) => cell.revealed).length }}
      />

      <div
        aria-label={t('play.minesweeper.boardLabel')}
        className={styles.board}
        role="group"
        style={{ '--columns': setup.columns } as React.CSSProperties}
      >
        {field.map((cells, row) =>
          cells.map((cell, column) => (
            <button
              aria-label={t('play.minesweeper.cell', { column: column + 1, row: row + 1 })}
              className={classNames(
                styles.cell,
                cell.revealed && styles.open,
                cell.revealed && cell.mine && styles.mine,
                cell.revealed && styles[`near${cell.adjacent}`]
              )}
              key={`${row}-${column}`}
              onClick={() => open(row, column)}
              onContextMenu={(event) => {
                event.preventDefault();
                flag(row, column);
              }}
              type="button"
            >
              {symbolOf(cell)}
            </button>
          ))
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

      <StatusLine>{t('play.minesweeper.hint')}</StatusLine>
    </div>
  );
}

Minesweeper.displayName = 'Minesweeper';

export default Minesweeper;
