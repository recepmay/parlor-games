'use client';

import classNames from 'classnames';
import { useMemo, useState } from 'react';

import type { GameProps, GameResult } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import AnswerForm from '@/components/molecules/answer-form/answer-form';
import { useT } from '@/libraries/contexts/i18n-context';
import { useMatchResult } from '@/libraries/hooks/game/use-match-result';
import { focusOnMount } from '@/libraries/utilities/browser/focus';
import layout from '@/styles/layout.module.scss';

import {
  bestPossibleGuesses,
  createGuessGame,
  type GuessError,
  makeGuess,
  RANGES,
} from './guess-the-number.logic';
import styles from './guess-the-number.module.scss';

function GuessTheNumber({ difficulty, onFinish }: GameProps) {
  const { t } = useT();
  const range = RANGES[difficulty];
  const [game, setGame] = useState(() => createGuessGame(range));
  const [error, setError] = useState<GuessError | null>(null);

  const attempts = game.guesses.length;
  const hasWon = game.status === 'won';

  const result = useMemo<GameResult | null>(() => {
    if (!hasWon) return null;

    return {
      headline: t('play.guessTheNumber.headline', { count: attempts }),
      outcome: 'win',
      summary: t('play.guessTheNumber.summary', {
        best: bestPossibleGuesses(range),
        secret: game.secret,
      }),
    };
  }, [attempts, game.secret, hasWon, range, t]);

  useMatchResult(result, onFinish);

  const submitGuess = (rawInput: string) => {
    const attempt = makeGuess(game, rawInput);

    if (!attempt.ok) {
      setError(attempt.error);

      return false;
    }

    setError(null);
    setGame(attempt.state);

    return true;
  };

  const errorMessages: Record<GuessError, string> = {
    invalid: t('play.guessTheNumber.invalid', { highest: range.highest, lowest: range.lowest }),
    'out-of-range': t('play.guessTheNumber.outOfRange', {
      highest: range.highest,
      lowest: range.lowest,
    }),
    repeated: t('play.guessTheNumber.repeated'),
  };

  const lastGuess = game.guesses.at(-1);

  const status = (() => {
    if (error) return { text: errorMessages[error], tone: 'danger' as const };

    if (!lastGuess) {
      return {
        text: t('play.guessTheNumber.start', { highest: range.highest, lowest: range.lowest }),
        tone: 'neutral' as const,
      };
    }

    if (lastGuess.hint === 'correct') {
      return {
        text: t('play.guessTheNumber.correct', { count: attempts, value: lastGuess.value }),
        tone: 'success' as const,
      };
    }

    return {
      text:
        lastGuess.hint === 'higher'
          ? t('play.guessTheNumber.tooLow', { value: lastGuess.value })
          : t('play.guessTheNumber.tooHigh', { value: lastGuess.value }),
      tone: 'neutral' as const,
    };
  })();

  const hintLabels = {
    correct: t('play.guessTheNumber.hintCorrect'),
    higher: t('play.guessTheNumber.hintHigher'),
    lower: t('play.guessTheNumber.hintLower'),
  };

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{
          label: t('play.guessTheNumber.possible'),
          neutral: true,
          score: game.highestPossible - game.lowestPossible + 1,
        }}
        you={{ label: t('play.guessTheNumber.attempts'), score: attempts }}
      />

      <p className={layout.hint}>
        {t('play.guessTheNumber.between', {
          highest: game.highestPossible,
          lowest: game.lowestPossible,
        })}
      </p>

      <AnswerForm
        buttonLabel={t('play.guessTheNumber.guess')}
        disabled={hasWon}
        inputMode="numeric"
        inputRef={focusOnMount}
        label={t('play.guessTheNumber.inputLabel', {
          highest: range.highest,
          lowest: range.lowest,
        })}
        onSubmit={submitGuess}
      />

      <StatusLine tone={status.tone}>{status.text}</StatusLine>

      {attempts > 0 && (
        <ol aria-label={t('play.guessTheNumber.historyLabel')} className={styles.history}>
          {game.guesses.map((record, index) => (
            <li className={classNames(styles.guess, styles[record.hint])} key={record.value}>
              <span className={styles.value}>{record.value}</span>

              <span className={styles.hint}>
                <span className="visuallyHidden">
                  {t('play.guessTheNumber.guessNumber', { number: index + 1 })}{' '}
                </span>

                {hintLabels[record.hint]}
              </span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

GuessTheNumber.displayName = 'GuessTheNumber';

export default GuessTheNumber;
