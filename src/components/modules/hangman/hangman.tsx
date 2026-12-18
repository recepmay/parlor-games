'use client';

import classNames from 'classnames';
import { useEffect, useMemo, useState } from 'react';

import type { LevelGameProps } from '@/types/game';

import Keycap from '@/components/atoms/keycap/keycap';
import LetterSlots from '@/components/atoms/letter-slots/letter-slots';
import StatusLine from '@/components/atoms/status-line/status-line';
import { useContent, useT } from '@/libraries/contexts/i18n-context';
import { useLater } from '@/libraries/hooks/use-later';
import { useWindowKey } from '@/libraries/hooks/use-window-key';
import { drawFresh } from '@/libraries/utilities/fresh-picks';
import { wordsForTier } from '@/libraries/utilities/levels';
import { pick } from '@/libraries/utilities/random';
import layout from '@/styles/layout.module.scss';

import {
  BODY_PARTS,
  guessLetter,
  type HangmanState,
  isLost,
  isWon,
  MAX_MISSES,
  misses,
  partsAfter,
  revealedIndexes,
} from './hangman.logic';
import styles from './hangman.module.scss';

const ROWS = ['abcdefghi', 'jklmnopqr', 'stuvwxyz'];

function Hangman({ difficulty, onFinish }: LevelGameProps) {
  const { t } = useT();
  const { hangman } = useContent();
  const later = useLater();
  const round = useMemo(() => {
    const category = pick(hangman.categories);
    // Shorter words are easier and longer ones harder: the category's words are cut into five slices by length.
    const [word] = drawFresh(
      { keyOf: (candidate) => candidate, scope: `hangman-${category.id}-${difficulty}` },
      wordsForTier(category.words, difficulty),
      1
    );
    return { category, word: word as string };
  }, [hangman, difficulty]);
  const [state, setState] = useState<HangmanState>({ guessed: [], word: round.word });

  const won = isWon(state);
  const lost = isLost(state);
  const over = won || lost;
  const missed = misses(state);
  const parts = partsAfter(missed.length);

  useEffect(() => {
    if (!over) return;
    return later(
      () =>
        onFinish({
          outcome: won ? 'win' : 'lose',
          summary: t('play.hangman.wordWas', { word: round.word }),
        }),
      1300
    );
  }, [over, won, round.word, later, onFinish, t]);

  const guess = (letter: string) => setState((previousState) => guessLetter(previousState, letter));

  useWindowKey(
    'keydown',
    (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const key = event.key.toLowerCase();
      if (/^[a-z]$/.test(key)) guess(key);
    },
    { enabled: !over }
  );

  const status = won
    ? { text: t('play.hangman.won'), tone: 'success' as const }
    : lost
      ? { text: t('play.hangman.lost'), tone: 'danger' as const }
      : {
          text: t('play.hangman.missesLeft', { left: MAX_MISSES - missed.length }),
          tone: 'neutral' as const,
        };

  return (
    <div className={layout.stack}>
      <p className={styles.category}>
        {t('play.hangman.category', { category: round.category.label })}
      </p>

      <figure className={classNames(styles.figure, won && styles.cheer)}>
        <svg
          aria-label={t('play.hangman.figureLabel', {
            count: parts.length,
            total: BODY_PARTS.length,
          })}
          className={styles.svg}
          role="img"
          viewBox="0 0 200 250"
        >
          <rect className={styles.plinth} height="18" rx="9" width="140" x="30" y="218" />
          {parts.includes('head') && (
            <circle className={classNames(styles.part, styles.head)} cx="100" cy="68" r="22" />
          )}
          {parts.includes('body') && (
            <path className={styles.part} d="M100 92 L100 152" pathLength={1} />
          )}
          {parts.includes('leftArm') && (
            <path className={styles.part} d="M100 108 L68 138" pathLength={1} />
          )}
          {parts.includes('rightArm') && (
            <path className={styles.part} d="M100 108 L132 138" pathLength={1} />
          )}
          {parts.includes('leftLeg') && (
            <path className={styles.part} d="M100 152 L76 214" pathLength={1} />
          )}
          {parts.includes('rightLeg') && (
            <path className={styles.part} d="M100 152 L124 214" pathLength={1} />
          )}
          {lost && (
            <g className={styles.eyes}>
              <path d="M91 62 l6 6 m0 -6 l-6 6 M103 62 l6 6 m0 -6 l-6 6" />
            </g>
          )}
        </svg>
        <figcaption aria-hidden="true" className={styles.row}>
          {BODY_PARTS.map((part, index) => (
            <span
              className={classNames(styles.slot, index < parts.length && styles.slotFilled)}
              key={part}
            />
          ))}
        </figcaption>
      </figure>

      <LetterSlots
        answer={round.word}
        label={t('play.hangman.wordLabel', { length: round.word.length })}
        revealed={revealedIndexes(state)}
        showAll={lost}
      />
      <StatusLine tone={status.tone}>{status.text}</StatusLine>

      <div aria-label={t('play.hangman.keyboardLabel')} className={styles.keyboard} role="group">
        {ROWS.map((letters) => (
          <div className={layout.center} key={letters} style={{ flexWrap: 'nowrap', gap: 6 }}>
            {[...letters].map((letter) => {
              const used = state.guessed.includes(letter);
              return (
                <Keycap
                  aria-label={letter}
                  className={styles.key}
                  disabled={used || over}
                  key={letter}
                  onClick={() => guess(letter)}
                  state={!used ? 'idle' : state.word.includes(letter) ? 'correct' : 'absent'}
                >
                  {letter.toUpperCase()}
                </Keycap>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

Hangman.displayName = 'Hangman';

export default Hangman;
