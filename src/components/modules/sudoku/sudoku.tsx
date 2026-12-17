'use client';

import classNames from 'classnames';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import type { GameProps } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import Button from '@/components/molecules/button/button';
import { useT } from '@/libraries/contexts/i18n-context';
import { useStopwatch } from '@/libraries/hooks/use-stopwatch';
import { useWindowKey } from '@/libraries/hooks/use-window-key';
import { formatClock } from '@/libraries/utilities/clock';
import layout from '@/styles/layout.module.scss';

import {
  CELL_COUNT,
  clearNote,
  columnOf,
  createPuzzle,
  findConflicts,
  findHint,
  type Grid,
  isSolved,
  MAX_MISTAKES,
  notesToDigits,
  peersOf,
  rowOf,
  SETUPS,
  SIZE,
  toggleNote,
} from './sudoku.logic';
import styles from './sudoku.module.scss';

const DIGITS = Array.from({ length: SIZE }, (_, digit) => digit + 1);
const ARROW_STEPS: Record<string, [number, number]> = {
  ArrowDown: [1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
  ArrowUp: [-1, 0],
};

function Sudoku({ difficulty, onFinish }: GameProps) {
  const { t } = useT();
  const [{ puzzle, solution }] = useState(() => createPuzzle(SETUPS[difficulty].clues));
  const [values, setValues] = useState<Grid>(puzzle);
  const [notes, setNotes] = useState<number[]>(() => Array<number>(CELL_COUNT).fill(0));
  const [selected, setSelected] = useState<null | number>(() => {
    const first = puzzle.findIndex((digit) => digit === 0);
    return first === -1 ? null : first;
  });
  const [notesMode, setNotesMode] = useState(false);
  const [mistakes, setMistakes] = useState(0);
  const [hints, setHints] = useState(0);
  const [started, setStarted] = useState(false);
  const [outcome, setOutcome] = useState<'lost' | 'won' | null>(null);
  const cellRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const boardRef = useRef<HTMLDivElement>(null);
  const seconds = useStopwatch(started && outcome === null);

  const done = outcome !== null;
  const conflicts = useMemo(() => findConflicts(values), [values]);
  const peers = useMemo(() => (selected === null ? [] : peersOf(selected)), [selected]);
  const selectedValue = selected === null ? 0 : (values[selected] as number);
  const isLocked = useCallback(
    (index: number) => puzzle[index] !== 0 || values[index] === solution[index],
    [puzzle, solution, values]
  );

  // Keep keyboard focus on the selected cell once the player is using the board.
  useEffect(() => {
    if (selected === null || !boardRef.current?.contains(document.activeElement)) return;
    cellRefs.current[selected]?.focus();
  }, [selected]);

  const finish = useCallback(
    (result: 'lost' | 'won', nextMistakes: number) => {
      setOutcome(result);
      onFinish(
        result === 'won'
          ? {
              outcome: 'win',
              summary: t('play.sudoku.summaryWon', {
                mistakes: nextMistakes,
                time: formatClock(seconds),
              }),
            }
          : { outcome: 'lose', summary: t('play.sudoku.summaryLost', { count: MAX_MISTAKES }) }
      );
    },
    [onFinish, seconds, t]
  );

  const place = (index: number, digit: number, nextMistakes: number) => {
    const nextValues = [...values];
    nextValues[index] = digit;
    setValues(nextValues);
    const nextNotes = [...notes];
    nextNotes[index] = 0;
    if (digit === solution[index])
      for (const peer of peersOf(index))
        nextNotes[peer] = clearNote(nextNotes[peer] as number, digit);
    setNotes(nextNotes);
    if (isSolved(nextValues, solution)) finish('won', nextMistakes);
  };

  const enter = (digit: number) => {
    if (done || selected === null || isLocked(selected)) return;
    setStarted(true);
    if (notesMode && values[selected] === 0) {
      const nextNotes = [...notes];
      nextNotes[selected] = toggleNote(notes[selected] as number, digit);
      setNotes(nextNotes);
      return;
    }
    if (values[selected] === digit) return;
    let nextMistakes = mistakes;
    if (digit !== solution[selected]) {
      nextMistakes = mistakes + 1;
      setMistakes(nextMistakes);
    }
    place(selected, digit, nextMistakes);
    if (nextMistakes >= MAX_MISTAKES) finish('lost', nextMistakes);
  };

  const erase = () => {
    if (done || selected === null || isLocked(selected)) return;
    const nextValues = [...values];
    nextValues[selected] = 0;
    setValues(nextValues);
    const nextNotes = [...notes];
    nextNotes[selected] = 0;
    setNotes(nextNotes);
  };

  const hint = () => {
    if (done) return;
    const found = findHint(values, solution, selected);
    if (!found) return;
    setStarted(true);
    setHints((current) => current + 1);
    setSelected(found.index);
    place(found.index, found.value, mistakes);
  };

  const move = (key: string) => {
    const step = ARROW_STEPS[key];
    if (!step) return;
    const row = Math.min(SIZE - 1, Math.max(0, rowOf(selected ?? 0) + step[0]));
    const column = Math.min(SIZE - 1, Math.max(0, columnOf(selected ?? 0) + step[1]));
    setSelected(row * SIZE + column);
  };

  useWindowKey('keydown', (event) => {
    if (done || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key in ARROW_STEPS) {
      event.preventDefault();
      move(event.key);
    } else if (/^[1-9]$/.test(event.key)) enter(Number(event.key));
    else if (['0', 'Backspace', 'Delete'].includes(event.key)) erase();
    else if (event.key.toLowerCase() === 'n') setNotesMode((current) => !current);
    else if (event.key.toLowerCase() === 'h') hint();
  });

  const describeCell = (index: number) => {
    const value = values[index] as number;
    const marks = notesToDigits(notes[index] as number);
    const state =
      puzzle[index] !== 0
        ? t('play.sudoku.stateGiven', { value })
        : value !== 0
          ? String(value)
          : marks.length > 0
            ? t('play.sudoku.stateNotes', { notes: marks.join(', ') })
            : t('play.sudoku.stateEmpty');
    return t('play.sudoku.cell', {
      column: columnOf(index) + 1,
      row: rowOf(index) + 1,
      state,
    });
  };

  const status =
    outcome === 'won'
      ? { text: t('play.sudoku.solved'), tone: 'you' as const }
      : outcome === 'lost'
        ? { text: t('play.sudoku.failed', { count: MAX_MISTAKES }), tone: 'cpu' as const }
        : conflicts.size > 0
          ? { text: t('play.sudoku.conflict'), tone: 'cpu' as const }
          : { text: t('play.sudoku.prompt'), tone: 'neutral' as const };

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{
          label: t('play.sudoku.mistakes'),
          score: `${mistakes} / ${MAX_MISTAKES}`,
        }}
        middle={t('play.sudoku.time', { time: formatClock(seconds) })}
        you={{ label: t('play.sudoku.hints'), neutral: false, score: hints }}
      />

      <div
        aria-label={t('play.sudoku.boardLabel')}
        className={styles.board}
        ref={boardRef}
        role="group"
      >
        {values.map((value, index) => {
          const marks = notesToDigits(notes[index] as number);
          return (
            <button
              aria-label={describeCell(index)}
              className={classNames(
                styles.cell,
                columnOf(index) % 3 === 2 && columnOf(index) !== SIZE - 1 && styles.boxRight,
                rowOf(index) % 3 === 2 && rowOf(index) !== SIZE - 1 && styles.boxBottom,
                selected !== null && peers.includes(index) && styles.peer,
                selected !== null &&
                  selectedValue !== 0 &&
                  value === selectedValue &&
                  styles.sameValue,
                puzzle[index] !== 0 && styles.given,
                conflicts.has(index) && styles.conflict,
                value !== 0 && puzzle[index] === 0 && value !== solution[index] && styles.wrong,
                selected === index && styles.selected
              )}
              key={index}
              onClick={() => {
                setSelected(index);
                setStarted(true);
              }}
              ref={(element) => {
                cellRefs.current[index] = element;
              }}
              tabIndex={(selected ?? 0) === index ? 0 : -1}
              type="button"
            >
              {value !== 0 ? (
                <span aria-hidden="true">{value}</span>
              ) : (
                marks.length > 0 && (
                  <span aria-hidden="true" className={styles.notes}>
                    {DIGITS.map((digit) => (
                      <span key={digit}>{marks.includes(digit) ? digit : ''}</span>
                    ))}
                  </span>
                )
              )}
            </button>
          );
        })}
      </div>

      <div aria-label={t('play.sudoku.padLabel')} className={styles.pad} role="group">
        {DIGITS.map((digit) => (
          <button
            className={styles.padButton}
            disabled={done || values.filter((value) => value === digit).length >= SIZE}
            key={digit}
            onClick={() => enter(digit)}
            type="button"
          >
            {digit}
          </button>
        ))}
      </div>

      <div className={layout.center}>
        <Button
          aria-pressed={notesMode}
          disabled={done}
          icon="hint"
          onClick={() => setNotesMode((current) => !current)}
          size="sm"
          variant={notesMode ? 'primary' : 'secondary'}
        >
          {notesMode ? t('play.sudoku.notesOn') : t('play.sudoku.notesOff')}
        </Button>
        <Button disabled={done} onClick={erase} size="sm" variant="secondary">
          {t('play.sudoku.erase')}
        </Button>
        <Button disabled={done} onClick={hint} size="sm" variant="secondary">
          {t('play.sudoku.hint')}
        </Button>
      </div>

      <p className={layout.hint}>{t('play.sudoku.keys')}</p>
      <StatusLine tone={status.tone}>{status.text}</StatusLine>
    </div>
  );
}

Sudoku.displayName = 'Sudoku';

export default Sudoku;
