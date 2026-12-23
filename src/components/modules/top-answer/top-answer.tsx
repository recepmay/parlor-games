'use client';

import classNames from 'classnames';
import { type FormEvent, useEffect, useMemo, useRef, useState } from 'react';

import type { GameProps } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import TextField from '@/components/atoms/text-field/text-field';
import Button from '@/components/molecules/button/button';
import { useLocalized, useT } from '@/libraries/contexts/i18n-context';
import { drawFresh } from '@/libraries/utilities/fresh-picks';
import englishContent from '@/locales/en/content/top-answer.json';
import layout from '@/styles/layout.module.scss';

import {
  cpuAnswer,
  findAnswer,
  judge,
  pointsFor,
  ROUND_COUNT,
  type SurveyAnswer,
} from './top-answer.logic';
import styles from './top-answer.module.scss';

/** One entry for every language. Only this game downloads it. */
const CONTENT = { en: englishContent };

interface Played {
  cpu: null | SurveyAnswer;
  typed: string;
  yours: null | SurveyAnswer;
}

function TopAnswer({ difficulty, onFinish }: GameProps) {
  const { t } = useT();
  const topAnswer = useLocalized(CONTENT);
  const questions = useMemo(
    () =>
      drawFresh(
        { keyOf: (question) => question.prompt, scope: 'top-answer' },
        topAnswer.questions,
        ROUND_COUNT
      ),
    [topAnswer.questions]
  );
  const [index, setIndex] = useState(0);
  const [guess, setGuess] = useState('');
  const [played, setPlayed] = useState<null | Played>(null);
  const [totals, setTotals] = useState({ cpu: 0, you: 0 });
  const inputRef = useRef<HTMLInputElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);

  const question = questions[index] as (typeof questions)[number];
  const sorted = useMemo(
    () =>
      [...question.answers].sort(
        (firstAnswer, secondAnswer) => secondAnswer.count - firstAnswer.count
      ),
    [question]
  );

  useEffect(() => {
    if (played) nextRef.current?.focus();
    else inputRef.current?.focus({ preventScroll: true });
  }, [played, index]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (played || guess.trim() === '') return;
    const yours = findAnswer(guess, question.answers);
    const cpu = cpuAnswer(question.answers, difficulty);
    setPlayed({ cpu, typed: guess.trim(), yours });
    setTotals((previousTotals) => ({
      cpu: previousTotals.cpu + pointsFor(cpu),
      you: previousTotals.you + pointsFor(yours),
    }));
  };

  const next = () => {
    if (index + 1 >= ROUND_COUNT) {
      onFinish({
        outcome: judge(totals.you, totals.cpu),
        summary: t('race.summary', { cpu: totals.cpu, you: totals.you }),
      });
      return;
    }
    setIndex(index + 1);
    setPlayed(null);
    setGuess('');
  };

  const status = played
    ? {
        text: played.yours
          ? t('play.topAnswer.youScored', { points: played.yours.count })
          : t('play.topAnswer.youMissed', { typed: played.typed }),
        tone: (pointsFor(played.yours) > pointsFor(played.cpu)
          ? 'you'
          : pointsFor(played.yours) < pointsFor(played.cpu)
            ? 'cpu'
            : 'neutral') as 'cpu' | 'neutral' | 'you',
      }
    : { text: t('play.topAnswer.prompt'), tone: 'neutral' as const };

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{ label: t('common.cpu'), score: totals.cpu }}
        middle={t('race.round', { current: index + 1, total: ROUND_COUNT })}
        you={{ label: t('common.you'), score: totals.you }}
      />

      <div className={classNames(layout.prompt, layout.promptRoom)}>
        <p className={styles.survey}>{t('play.topAnswer.survey')}</p>
        <h3 className={layout.promptTitle}>{question.prompt}</h3>
      </div>

      <form className={layout.answerRow} noValidate onSubmit={submit}>
        <TextField
          autoCapitalize="off"
          autoComplete="off"
          disabled={played !== null}
          hideLabel
          inputRef={inputRef}
          label={t('play.topAnswer.inputLabel')}
          onChange={setGuess}
          placeholder={t('play.topAnswer.placeholder')}
          spellCheck={false}
          value={guess}
          width="compact"
        />
        <Button disabled={played !== null || guess.trim() === ''} type="submit" variant="accent">
          {t('play.topAnswer.submit')}
        </Button>
      </form>

      <ol aria-label={t('play.topAnswer.boardLabel')} className={styles.board}>
        {sorted.map((answer) => {
          const isYours = played?.yours === answer;
          const isCpu = played?.cpu === answer;
          const revealed = played !== null;
          return (
            <li
              className={classNames(
                styles.row,
                revealed && styles.revealed,
                isYours && styles.yours,
                isCpu && styles.cpu
              )}
              key={answer.text}
            >
              <span
                aria-hidden="true"
                className={styles.bar}
                style={{ width: revealed ? `${answer.count}%` : '0%' }}
              />
              <span className={styles.text}>
                {revealed ? answer.text : t('play.topAnswer.hidden')}
              </span>
              {revealed && (
                <span className={styles.tags}>
                  {isYours && <span className={styles.tag}>{t('common.you')}</span>}
                  {isCpu && (
                    <span className={classNames(styles.tag, styles.tagCpu)}>{t('common.cpu')}</span>
                  )}
                </span>
              )}
              <span className={styles.count}>{revealed ? answer.count : ''}</span>
            </li>
          );
        })}
      </ol>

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

TopAnswer.displayName = 'TopAnswer';

export default TopAnswer;
