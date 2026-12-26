'use client';

import classNames from 'classnames';
import { useEffect, useMemo, useState } from 'react';

import type { LevelGameProps } from '@/types/game';

import Keycap from '@/components/atoms/keycap/keycap';
import LetterSlots from '@/components/atoms/letter-slots/letter-slots';
import StatusLine from '@/components/atoms/status-line/status-line';
import { useLocalized, useT } from '@/libraries/contexts/i18n-context';
import { useLater } from '@/libraries/hooks/browser/use-later';
import { useWindowKey } from '@/libraries/hooks/browser/use-window-key';
import { drawFresh } from '@/libraries/utilities/game/fresh-picks';
import { wordsForTier } from '@/libraries/utilities/game/levels';
import { pick } from '@/libraries/utilities/game/random';
import englishContent from '@/locales/en/content/hangman.json';
import layout from '@/styles/layout.module.scss';

import HangmanFigure from './components/hangman-figure';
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
import { createLook } from './hangman.look';
import styles from './hangman.module.scss';

/** One entry for every language. Only this game downloads it. */
const CONTENT = { en: englishContent };

const ROWS = ['abcdefghi', 'jklmnopqr', 'stuvwxyz'];

/** How long the figure celebrates before the result panel takes over. */
const CELEBRATION_MS = 2600;
const LOSS_PAUSE_MS = 3200;

function Hangman({ difficulty, onFinish }: LevelGameProps) {
  const { t } = useT();
  const hangman = useLocalized(CONTENT);
  const later = useLater();

  const round = useMemo(() => {
    const category = pick(hangman.categories);

    // Shorter words are easier and longer ones harder: the category's words are cut into five slices by length.
    const [word] = drawFresh(
      { keyOf: (candidate) => candidate, scope: `hangman-${category.id}-${difficulty}` },
      wordsForTier(category.words, difficulty),
      1
    );

    return { category, look: createLook(), word: word as string };
  }, [hangman, difficulty]);

  const [state, setState] = useState<HangmanState>({ guessed: [], word: round.word });

  const won = isWon(state);
  const lost = isLost(state);
  const over = won || lost;
  const missed = misses(state);
  const parts = partsAfter(missed.length);
  // A saved word brings the whole figure to life, so it can cheer with both arms and legs.
  const drawn = won ? BODY_PARTS : parts;

  useEffect(() => {
    if (!over) return;

    return later(
      () =>
        onFinish({
          outcome: won ? 'win' : 'lose',
          summary: t('play.hangman.wordWas', { word: round.word }),
        }),
      won ? CELEBRATION_MS : LOSS_PAUSE_MS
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

      <figure className={styles.figure}>
        <HangmanFigure
          drawn={drawn}
          label={t('play.hangman.figureLabel', {
            count: parts.length,
            total: BODY_PARTS.length,
          })}
          look={round.look}
          missCount={missed.length}
          outcome={won ? 'won' : lost ? 'lost' : 'playing'}
        />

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
          <div className={styles.keyRow} key={letters}>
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
