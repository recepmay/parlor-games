'use client';

import classNames from 'classnames';
import { useMemo, useState } from 'react';

import type { GameProps } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import Button from '@/components/molecules/button/button';
import { useT } from '@/libraries/contexts/i18n-context';
import layout from '@/styles/layout.module.scss';

import {
  createSecret,
  type Feedback,
  isSolved,
  paletteFor,
  type PegColor,
  scoreGuess,
  SETUPS,
} from './mastermind.logic';
import styles from './mastermind.module.scss';

/** A shape inside each peg, so colours can be told apart without relying on colour alone. */
const PEG_SYMBOLS: Record<PegColor, string> = {
  blue: '▲',
  green: '■',
  orange: '◆',
  pink: '♥',
  purple: '★',
  red: '●',
  white: '✚',
  yellow: '▼',
};

interface GuessRow {
  feedback: Feedback;
  pegs: PegColor[];
}

function Mastermind({ difficulty, onFinish }: GameProps) {
  const { t } = useT();
  const setup = SETUPS[difficulty];
  const palette = paletteFor(setup);
  const [secret] = useState<PegColor[]>(() => createSecret(setup));
  const [rows, setRows] = useState<GuessRow[]>([]);
  const [draft, setDraft] = useState<(null | PegColor)[]>(() => Array(setup.length).fill(null));
  const [selected, setSelected] = useState(0);
  const [outcome, setOutcome] = useState<'lost' | 'won' | null>(null);

  const complete = draft.every((peg) => peg !== null);
  const attemptsLeft = setup.attempts - rows.length;
  const done = outcome !== null;
  const colorName = (color: PegColor) => t(`play.mastermind.color.${color}`);

  const place = (color: PegColor) => {
    if (done) return;
    const next = [...draft];
    next[selected] = color;
    setDraft(next);
    const nextEmpty = next.findIndex((peg, index) => peg === null && index !== selected);
    setSelected(nextEmpty >= 0 ? nextEmpty : selected);
  };

  const clearSlot = () => {
    if (done) return;
    const next = [...draft];
    next[selected] = null;
    setDraft(next);
  };

  const submit = () => {
    if (done || !complete) return;
    const pegs = draft as PegColor[];
    const feedback = scoreGuess(secret, pegs);
    const nextRows = [...rows, { feedback, pegs }];
    setRows(nextRows);
    setDraft(Array(setup.length).fill(null));
    setSelected(0);
    if (isSolved(feedback, setup)) {
      setOutcome('won');
      onFinish({
        outcome: 'win',
        summary: t('play.mastermind.solved', { count: nextRows.length }),
      });
    } else if (nextRows.length >= setup.attempts) {
      setOutcome('lost');
      onFinish({ outcome: 'lose', summary: t('play.mastermind.failed') });
    }
  };

  const status = useMemo(() => {
    if (outcome === 'won')
      return { text: t('play.mastermind.solved', { count: rows.length }), tone: 'you' as const };
    if (outcome === 'lost') return { text: t('play.mastermind.failed'), tone: 'cpu' as const };
    const last = rows[rows.length - 1];
    if (last)
      return {
        text: t('play.mastermind.feedback', {
          exact: last.feedback.exact,
          misplaced: last.feedback.misplaced,
        }),
        tone: 'neutral' as const,
      };
    return { text: t('play.mastermind.prompt', { count: setup.length }), tone: 'neutral' as const };
  }, [outcome, rows, setup.length, t]);

  const pegLabel = (color: null | PegColor, index: number) =>
    t('play.mastermind.slot', {
      color: color ? colorName(color) : t('play.mastermind.emptySlot'),
      index: index + 1,
    });

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{ label: t('play.mastermind.length'), neutral: true, score: setup.length }}
        middle={t('play.mastermind.attemptsLeft', { count: attemptsLeft })}
        you={{ label: t('play.mastermind.guesses'), score: rows.length }}
      />

      {done && (
        <div className={styles.reveal}>
          <p className={styles.revealLabel}>{t('play.mastermind.secretWas')}</p>
          <div className={styles.pegs}>
            {secret.map((color, index) => (
              <Peg color={color} key={index} label={colorName(color)} symbol={PEG_SYMBOLS[color]} />
            ))}
          </div>
        </div>
      )}

      {!done && (
        <div className={styles.workbench}>
          <div aria-label={t('play.mastermind.draftLabel')} className={styles.pegs} role="group">
            {draft.map((color, index) => (
              <button
                aria-label={pegLabel(color, index)}
                aria-pressed={selected === index}
                className={classNames(styles.slot, selected === index && styles.slotSelected)}
                key={index}
                onClick={() => setSelected(index)}
                type="button"
              >
                {color ? <Peg color={color} symbol={PEG_SYMBOLS[color]} /> : null}
              </button>
            ))}
          </div>
          <div
            aria-label={t('play.mastermind.paletteLabel')}
            className={styles.palette}
            role="group"
          >
            {palette.map((color) => (
              <button
                aria-label={colorName(color)}
                className={styles.paletteButton}
                key={color}
                onClick={() => place(color)}
                type="button"
              >
                <Peg color={color} symbol={PEG_SYMBOLS[color]} />
              </button>
            ))}
          </div>
          <div className={layout.center}>
            <Button onClick={clearSlot} size="sm" variant="secondary">
              {t('play.mastermind.clear')}
            </Button>
            <Button disabled={!complete} onClick={submit} size="sm">
              {t('play.mastermind.submit')}
            </Button>
          </div>
        </div>
      )}

      {/* Under the workbench, which then stays where it is while the list grows. */}
      <ol aria-label={t('play.mastermind.historyLabel')} className={styles.history}>
        {rows.map((row, rowIndex) => (
          <li
            aria-label={t('play.mastermind.rowLabel', {
              colors: row.pegs.map(colorName).join(', '),
              exact: row.feedback.exact,
              index: rowIndex + 1,
              misplaced: row.feedback.misplaced,
            })}
            className={styles.row}
            key={rowIndex}
          >
            <span aria-hidden="true" className={styles.pegs}>
              {row.pegs.map((color, index) => (
                <Peg color={color} key={index} symbol={PEG_SYMBOLS[color]} />
              ))}
            </span>
            <span aria-hidden="true" className={styles.pins}>
              {Array.from({ length: setup.length }, (_, index) => (
                <span
                  className={classNames(
                    styles.pin,
                    index < row.feedback.exact
                      ? styles.pinExact
                      : index < row.feedback.exact + row.feedback.misplaced && styles.pinMisplaced
                  )}
                  key={index}
                />
              ))}
            </span>
          </li>
        ))}
      </ol>

      <StatusLine tone={status.tone}>{status.text}</StatusLine>
    </div>
  );
}

function Peg({ color, label, symbol }: { color: PegColor; label?: string; symbol: string }) {
  return (
    <span
      aria-label={label}
      className={classNames(styles.peg, styles[color])}
      role={label ? 'img' : undefined}
    >
      <span aria-hidden="true">{symbol}</span>
    </span>
  );
}

Mastermind.displayName = 'Mastermind';

export default Mastermind;
