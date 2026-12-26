'use client';

import classNames from 'classnames';
import { type FormEvent, useEffect, useId, useMemo, useRef, useState } from 'react';

import type { GameProps } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import TextField from '@/components/atoms/text-field/text-field';
import Button from '@/components/molecules/button/button';
import { useLocalized, useT } from '@/libraries/contexts/i18n-context';
import { compareScores } from '@/libraries/utilities/game/outcome';
import { sample } from '@/libraries/utilities/game/random';
import englishContent from '@/locales/en/content/ballpark.json';
import layout from '@/styles/layout.module.scss';

import {
  type BallparkQuestion,
  cpuGuess,
  parseNumber,
  ROUND_COUNT,
  roundWinner,
  type RoundWinner,
} from './ballpark.logic';
import styles from './ballpark.module.scss';

/** One entry for every language. Only this game downloads it. */
const CONTENT = { en: englishContent };

interface Played {
  cpu: number;
  winner: RoundWinner;
  you: number;
}

/** Stands in a box until the round is played. */
const UNKNOWN_AMOUNT = '?';

function Ballpark({ difficulty, onFinish }: GameProps) {
  const { locale, t } = useT();
  const ballpark = useLocalized(CONTENT);
  const errorId = useId();

  const questions = useMemo(
    () => sample<BallparkQuestion>(ballpark.questions as BallparkQuestion[], ROUND_COUNT),
    [ballpark.questions]
  );

  const [index, setIndex] = useState(0);
  const [text, setText] = useState('');
  const [invalid, setInvalid] = useState(false);
  const [played, setPlayed] = useState<null | Played>(null);
  const [score, setScore] = useState({ cpu: 0, you: 0 });
  const inputRef = useRef<HTMLInputElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);

  const question = questions[index] as BallparkQuestion;

  const formatAmount = (value: number) =>
    question.kind === 'year' ? String(value) : value.toLocaleString(locale);

  useEffect(() => {
    if (played) nextRef.current?.focus();
    else inputRef.current?.focus({ preventScroll: true });
  }, [played, index]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (played) return;
    const you = parseNumber(text);

    if (you === null) {
      setInvalid(true);

      return;
    }

    setInvalid(false);
    const cpu = cpuGuess(question, difficulty);
    const winner = roundWinner(question, you, cpu);
    setPlayed({ cpu, winner, you });
    setScore((previousScore) => ({
      cpu: previousScore.cpu + (winner === 'cpu' ? 1 : 0),
      you: previousScore.you + (winner === 'you' ? 1 : 0),
    }));
  };

  const next = () => {
    if (index + 1 >= ROUND_COUNT) {
      onFinish({
        outcome: compareScores(score.you, score.cpu),
        summary: t('race.summary', { cpu: score.cpu, you: score.you }),
      });

      return;
    }

    setIndex(index + 1);
    setPlayed(null);
    setText('');
  };

  const status = played
    ? played.winner === 'you'
      ? { text: t('play.ballpark.youCloser'), tone: 'you' as const }
      : played.winner === 'cpu'
        ? { text: t('play.ballpark.cpuCloser'), tone: 'cpu' as const }
        : { text: t('play.ballpark.tie'), tone: 'neutral' as const }
    : {
        text:
          question.kind === 'year'
            ? t('play.ballpark.hintYear')
            : t('play.ballpark.hintQuantity', { unit: question.unit }),
        tone: 'neutral' as const,
      };

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{ label: t('common.cpu'), score: score.cpu }}
        middle={t('race.round', { current: index + 1, total: ROUND_COUNT })}
        you={{ label: t('common.you'), score: score.you }}
      />

      <div className={classNames(layout.prompt, layout.promptRoom)}>
        <h3 className={layout.promptTitle}>{question.prompt}</h3>
      </div>

      <form className={layout.answerRow} noValidate onSubmit={submit}>
        <TextField
          aria-describedby={invalid ? errorId : undefined}
          autoComplete="off"
          disabled={played !== null}
          hideLabel
          inputMode="decimal"
          inputRef={inputRef}
          invalid={invalid}
          label={t('play.ballpark.inputLabel')}
          onChange={(value) => {
            setText(value);
            setInvalid(false);
          }}
          placeholder={t('play.ballpark.placeholder')}
          size="large"
          value={text}
          width="compact"
        />

        <Button disabled={played !== null} type="submit" variant="accent">
          {t('play.ballpark.lockIn')}
        </Button>
      </form>

      <p className={styles.error} id={errorId} role="alert">
        {invalid ? t('play.ballpark.invalid') : ''}
      </p>

      {/* The three boxes are there from the start, so the round's numbers do not push anything. */}
      <dl className={styles.reveal}>
        <div>
          <dt>{t('common.you')}</dt>

          <dd>{played ? formatAmount(played.you) : UNKNOWN_AMOUNT}</dd>
        </div>

        <div className={styles.truth}>
          <dt>{t('play.ballpark.answer')}</dt>

          <dd>{played ? formatAmount(question.answer) : UNKNOWN_AMOUNT}</dd>
        </div>

        <div>
          <dt>{t('common.cpu')}</dt>

          <dd>{played ? formatAmount(played.cpu) : UNKNOWN_AMOUNT}</dd>
        </div>
      </dl>

      <StatusLine tone={status.tone}>{status.text}</StatusLine>

      <div className={layout.actionSlot}>
        {played && (
          <Button icon="next" iconAfter onClick={next} ref={nextRef} variant="accent">
            {index + 1 >= ROUND_COUNT ? t('race.seeResult') : t('race.next')}
          </Button>
        )}
      </div>
    </div>
  );
}

Ballpark.displayName = 'Ballpark';

export default Ballpark;
