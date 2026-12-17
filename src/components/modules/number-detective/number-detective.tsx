'use client';

import classNames from 'classnames';
import { type FormEvent, useState } from 'react';

import type { GameProps } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import Button from '@/components/molecules/button/button';
import { useT } from '@/libraries/contexts/i18n-context';
import { useLater } from '@/libraries/hooks/use-later';
import { focusOnMount } from '@/libraries/utilities/focus';
import layout from '@/styles/layout.module.scss';

import {
  createQuestion,
  LIVES,
  parseAnswer,
  pointsFor,
  type Question,
  ROUNDS,
} from './number-detective.logic';
import styles from './number-detective.module.scss';

const FEEDBACK_MS = 1400;

interface Feedback {
  correct: boolean;
  earned: number;
}

function NumberDetective({ difficulty, onFinish }: GameProps) {
  const { t } = useT();
  const later = useLater();
  const [round, setRound] = useState(0);
  const [question, setQuestion] = useState<Question>(() => createQuestion(0, difficulty));
  const [answerText, setAnswerText] = useState('');
  const [invalid, setInvalid] = useState(false);
  const [lives, setLives] = useState(LIVES);
  const [score, setScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [usedHint, setUsedHint] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [finished, setFinished] = useState(false);

  const locked = feedback !== null || finished;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (locked) return;
    const answer = parseAnswer(answerText);
    if (answer === null) {
      setInvalid(true);
      return;
    }
    setInvalid(false);

    const correct = answer === question.answer;
    const earned = correct ? pointsFor(round, usedHint) : 0;
    const nextScore = score + earned;
    const nextCorrect = correctCount + (correct ? 1 : 0);
    const nextLives = correct ? lives : lives - 1;
    setScore(nextScore);
    setCorrectCount(nextCorrect);
    setLives(nextLives);
    setFeedback({ correct, earned });

    later(() => {
      const outOfLives = nextLives === 0;
      const lastRound = round + 1 === ROUNDS;
      if (outOfLives || lastRound) {
        setFinished(true);
        onFinish({
          outcome: outOfLives ? 'lose' : 'win',
          summary: t('play.numberDetective.summary', {
            correct: nextCorrect,
            rounds: ROUNDS,
            score: nextScore,
          }),
        });
        return;
      }
      setRound(round + 1);
      setQuestion(createQuestion(round + 1, difficulty));
      setAnswerText('');
      setUsedHint(false);
      setFeedback(null);
    }, FEEDBACK_MS);
  };

  const status = finished
    ? lives === 0
      ? { text: t('play.numberDetective.failed', { correct: correctCount }), tone: 'cpu' as const }
      : { text: t('play.numberDetective.done', { score }), tone: 'you' as const }
    : feedback
      ? feedback.correct
        ? {
            text: t('play.numberDetective.right', { points: feedback.earned }),
            tone: 'you' as const,
          }
        : {
            text: t('play.numberDetective.wrong', { answer: question.answer }),
            tone: 'cpu' as const,
          }
      : invalid
        ? { text: t('play.numberDetective.invalid'), tone: 'cpu' as const }
        : usedHint
          ? { text: t(`play.numberDetective.hint.${question.kind}`), tone: 'neutral' as const }
          : { text: t('play.numberDetective.prompt'), tone: 'neutral' as const };

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{ label: t('play.numberDetective.lives'), score: lives }}
        middle={t('play.numberDetective.question', {
          count: Math.min(round + 1, ROUNDS),
          total: ROUNDS,
        })}
        you={{ label: t('play.numberDetective.score'), score }}
      />

      <ol aria-label={t('play.numberDetective.sequenceLabel')} className={styles.sequence}>
        {question.terms.map((term, index) => {
          const hidden = index === question.hiddenIndex;
          const revealed = hidden && feedback !== null;
          return (
            <li
              aria-label={
                hidden && !revealed
                  ? t('play.numberDetective.missing')
                  : t('play.numberDetective.term', { value: term })
              }
              className={classNames(
                styles.term,
                hidden && !revealed && styles.hidden,
                revealed && (feedback.correct ? styles.right : styles.wrong)
              )}
              key={index}
            >
              <span aria-hidden="true">{hidden && !revealed ? '?' : term}</span>
            </li>
          );
        })}
      </ol>

      <form className={styles.form} noValidate onSubmit={submit}>
        <label className={styles.label} htmlFor="number-detective-answer">
          {t('play.numberDetective.answerLabel')}
        </label>
        <input
          aria-invalid={invalid}
          autoComplete="off"
          className={styles.input}
          disabled={locked}
          id="number-detective-answer"
          inputMode="numeric"
          onChange={(event) => {
            setAnswerText(event.target.value);
            setInvalid(false);
          }}
          ref={focusOnMount}
          type="text"
          value={answerText}
        />
        <div className={layout.center}>
          <Button disabled={locked || answerText.trim() === ''} size="sm" type="submit">
            {t('play.numberDetective.submit')}
          </Button>
          <Button
            disabled={locked || usedHint}
            icon="hint"
            onClick={() => setUsedHint(true)}
            size="sm"
            variant="secondary"
          >
            {t('play.numberDetective.hintButton')}
          </Button>
        </div>
      </form>

      <StatusLine tone={status.tone}>{status.text}</StatusLine>
    </div>
  );
}

NumberDetective.displayName = 'NumberDetective';

export default NumberDetective;
