'use client';

import classNames from 'classnames';
import { type CSSProperties, useCallback, useEffect, useMemo, useState } from 'react';

import type { Difficulty, GameProps } from '@/types/game';

import Keycap from '@/components/atoms/keycap/keycap';
import StatusLine from '@/components/atoms/status-line/status-line';
import words from '@/libraries/constants/game-data/five-letter-words.json';
import { useT } from '@/libraries/contexts/i18n-context';
import { useLater } from '@/libraries/hooks/browser/use-later';
import { useWindowKey } from '@/libraries/hooks/browser/use-window-key';
import { pick, randomBetween } from '@/libraries/utilities/game/random';

import {
  chooseCpuGuess,
  evaluateGuess,
  isSolved,
  keyboardStates,
  type LetterState,
  MAX_GUESSES,
  readGuesses,
  shareGridOf,
  WORD_LENGTH,
} from './five-letters.logic';
import styles from './five-letters.module.scss';

interface Row {
  guess: string;
  pattern: LetterState[];
}

const KEYBOARD = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
const validGuesses = new Set(words.guesses);

/** Average ms between CPU guesses, per difficulty. */
const CPU_PACE: Record<Difficulty, number> = { easy: 24000, hard: 9500, medium: 15000 };

function FiveLetters({ difficulty, mode, onFinish, progress, seed }: GameProps) {
  // Guesses only mean something for a word that is the same next time.
  const keptGuesses = seed === undefined ? undefined : progress;
  const { t } = useT();
  const later = useLater();
  const isSolo = mode === 'solo';

  const answer = useMemo(
    () =>
      seed === undefined
        ? pick(words.answers)
        : (words.answers[seed % words.answers.length] as string),
    [seed]
  );

  const [rows, setRows] = useState<Row[]>(() =>
    readGuesses(keptGuesses?.read() ?? '', (guess) => validGuesses.has(guess)).map((guess) => ({
      guess,
      pattern: evaluateGuess(guess, answer),
    }))
  );

  const [cpuRows, setCpuRows] = useState<Row[]>([]);
  const [current, setCurrent] = useState('');
  const [notice, setNotice] = useState<null | { text: string; tone: 'danger' | 'neutral' }>(null);
  const [shakeKey, setShakeKey] = useState(0);

  const youSolved = rows.some((row) => isSolved(row.pattern));
  const cpuSolved = cpuRows.some((row) => isSolved(row.pattern));
  const youOut = !youSolved && rows.length >= MAX_GUESSES;
  const cpuOut = !cpuSolved && cpuRows.length >= MAX_GUESSES;
  const { length: guessCount } = rows;

  // The result is known as soon as someone solves it, or both run out of guesses.
  // It cannot change afterwards: neither side can add a row once the game has ended.
  const ended: 'draw' | 'lose' | 'win' | null =
    youSolved && !(cpuSolved && cpuRows.length < rows.length)
      ? 'win'
      : cpuSolved
        ? 'lose'
        : youOut && isSolo
          ? 'lose'
          : youOut && cpuOut
            ? 'draw'
            : null;

  useEffect(() => {
    if (!ended) return;

    return later(
      () =>
        onFinish({
          outcome: ended,
          shareGrid: isSolo ? shareGridOf(rows) : undefined,
          shortResult: `${ended === 'win' ? guessCount : 'X'}/${MAX_GUESSES}`,
          summary: t('play.fiveLetters.answerWas', { word: answer.toUpperCase() }),
        }),
      1500
    );
  }, [ended, later, onFinish, t, answer, guessCount, isSolo, rows]);

  // The CPU guesses on a timer; once you are out of tries it hurries up so the game can end.
  useEffect(() => {
    if (isSolo || ended || cpuSolved || cpuOut) return;
    const pace = youOut ? 1000 : CPU_PACE[difficulty] * randomBetween(0.75, 1.25);

    return later(() => {
      const guess = chooseCpuGuess(cpuRows, words.answers, words.guesses, difficulty);
      setCpuRows((previousCpuRows) => [
        ...previousCpuRows,
        { guess, pattern: evaluateGuess(guess, answer) },
      ]);
    }, pace);
  }, [cpuRows, ended, cpuSolved, cpuOut, youOut, difficulty, answer, isSolo, later]);

  const canType = !ended && !youOut && !youSolved;

  const submit = useCallback(() => {
    if (current.length < WORD_LENGTH) {
      setNotice({ text: t('play.fiveLetters.tooShort'), tone: 'danger' });
      setShakeKey((previousShakeKey) => previousShakeKey + 1);

      return;
    }

    if (!validGuesses.has(current)) {
      setNotice({ text: t('play.fiveLetters.notAWord'), tone: 'danger' });
      setShakeKey((previousShakeKey) => previousShakeKey + 1);

      return;
    }

    setNotice(null);
    const nextRows = [...rows, { guess: current, pattern: evaluateGuess(current, answer) }];
    setRows(nextRows);
    keptGuesses?.write(nextRows.map((row) => row.guess).join(' '));
    setCurrent('');
  }, [current, answer, keptGuesses, rows, t]);

  const press = useCallback(
    (key: string) => {
      if (!canType) return;

      if (key === 'enter') submit();
      else if (key === 'backspace') setCurrent((previousInput) => previousInput.slice(0, -1));
      else if (/^[a-z]$/.test(key) && current.length < WORD_LENGTH) {
        setNotice(null);
        setCurrent((previousInput) => previousInput + key);
      }
    },
    [canType, submit, current.length]
  );

  useWindowKey(
    'keydown',
    (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const key = event.key.toLowerCase();

      if (key === 'enter' || key === 'backspace' || /^[a-z]$/.test(key)) {
        event.preventDefault();
        press(key);
      }
    },
    { enabled: canType }
  );

  const keyStates = useMemo(() => keyboardStates(rows), [rows]);

  const tone: 'cpu' | 'neutral' | 'you' =
    ended === 'win' ? 'you' : ended === 'lose' ? 'cpu' : 'neutral';

  const message = (() => {
    if (ended === 'win')
      return {
        text: isSolo ? t('play.fiveLetters.solved') : t('play.fiveLetters.youSolved'),
        tone,
      };
    if (ended === 'lose' && isSolo)
      return { text: t('play.fiveLetters.answerWas', { word: answer.toUpperCase() }), tone };
    if (ended === 'lose')
      return { text: t('play.fiveLetters.cpuSolved', { word: answer.toUpperCase() }), tone };
    if (ended === 'draw')
      return { text: t('play.fiveLetters.nobody', { word: answer.toUpperCase() }), tone };
    if (youOut) return { text: t('play.fiveLetters.outOfTries'), tone: 'neutral' as const };

    return notice ?? { text: t('play.fiveLetters.prompt'), tone: 'neutral' as const };
  })();

  return (
    <div className={styles.layout}>
      <div className={styles.main}>
        <div aria-label={t('play.fiveLetters.gridLabel')} className={styles.grid} role="grid">
          {Array.from({ length: MAX_GUESSES }, (_, rowIndex) => {
            const row = rows[rowIndex];
            const typing = rowIndex === rows.length && canType;

            const letters = row
              ? row.guess
              : typing
                ? current.padEnd(WORD_LENGTH)
                : ''.padEnd(WORD_LENGTH);

            return (
              <div
                className={classNames(
                  styles.row,
                  typing && notice?.tone === 'danger' && styles.shake
                )}
                // changing the key on each rejected word restarts the shake animation
                key={typing ? `typing-${shakeKey}` : rowIndex}
                role="row"
              >
                {[...letters].map((letter, index) => {
                  const state = row?.pattern[index];

                  return (
                    <span
                      aria-label={
                        state
                          ? t('play.fiveLetters.tileLabel', {
                              letter: letter.toUpperCase(),
                              state: t(`play.fiveLetters.state.${state}`),
                            })
                          : undefined
                      }
                      className={classNames(
                        styles.tile,
                        state && styles[state],
                        !row && letter.trim() && styles.filled
                      )}
                      key={index}
                      role="gridcell"
                      style={{ '--delay': `${index * 110}ms` } as CSSProperties}
                    >
                      {letter.trim().toUpperCase()}
                    </span>
                  );
                })}
              </div>
            );
          })}
        </div>

        {!isSolo && (
          <aside aria-label={t('play.fiveLetters.cpuBoard')} className={styles.opponent}>
            <span className={styles.opponentLabel}>{t('common.cpu')}</span>

            <div className={styles.mini}>
              {Array.from({ length: MAX_GUESSES }, (_, rowIndex) => (
                <div className={styles.miniRow} key={rowIndex}>
                  {Array.from({ length: WORD_LENGTH }, (_, index) => {
                    const state = cpuRows[rowIndex]?.pattern[index];

                    return (
                      <span
                        className={classNames(styles.miniTile, state && styles[state])}
                        key={index}
                      />
                    );
                  })}
                </div>
              ))}
            </div>

            <span className={styles.opponentCount}>
              {t('play.fiveLetters.cpuGuesses', { count: cpuRows.length, max: MAX_GUESSES })}
            </span>
          </aside>
        )}
      </div>

      <StatusLine tone={message.tone}>{message.text}</StatusLine>

      <div
        aria-label={t('play.fiveLetters.keyboardLabel')}
        className={styles.keyboard}
        role="group"
      >
        {KEYBOARD.map((letters, rowIndex) => (
          <div className={styles.keyRow} key={letters}>
            {rowIndex === 2 && (
              <Keycap disabled={!canType} onClick={() => press('enter')} wide>
                {t('play.fiveLetters.enter')}
              </Keycap>
            )}

            {[...letters].map((letter) => (
              <Keycap
                aria-label={letter}
                disabled={!canType}
                key={letter}
                onClick={() => press(letter)}
                state={keyStates.get(letter) ?? 'idle'}
              >
                {letter.toUpperCase()}
              </Keycap>
            ))}

            {rowIndex === 2 && (
              <Keycap
                aria-label={t('play.fiveLetters.backspace')}
                disabled={!canType}
                onClick={() => press('backspace')}
                wide
              >
                {t('play.fiveLetters.backspaceShort')}
              </Keycap>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

FiveLetters.displayName = 'FiveLetters';

export default FiveLetters;
