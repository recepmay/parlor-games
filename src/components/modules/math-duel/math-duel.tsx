'use client';

import { useCallback, useMemo, useState } from 'react';

import type { GameProps, GameResult } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import TimerBar from '@/components/atoms/timer-bar/timer-bar';
import AnswerForm from '@/components/molecules/answer-form/answer-form';
import PassScreen from '@/components/molecules/pass-screen/pass-screen';
import { useT } from '@/libraries/contexts/i18n-context';
import { useCountdown } from '@/libraries/hooks/game/use-countdown';
import { useMatchResult } from '@/libraries/hooks/game/use-match-result';
import { useSideNames } from '@/libraries/hooks/game/use-side-names';
import { focusOnMount } from '@/libraries/utilities/browser/focus';
import { outcomeOf } from '@/libraries/utilities/game/two-player';
import layout from '@/styles/layout.module.scss';

import {
  answerQuestion,
  createDuel,
  endTurn,
  type Operation,
  startTurn,
  TURN_SECONDS,
  winnerOf,
} from './math-duel.logic';
import styles from './math-duel.module.scss';

const SYMBOLS: Record<Operation, string> = {
  add: '+',
  divide: '÷',
  multiply: '×',
  subtract: '−',
};

function MathDuel({ difficulty, onFinish, players }: GameProps) {
  const { t } = useT();
  const [duel, setDuel] = useState(() => createDuel(difficulty));
  const names = useSideNames({ isAgainstCpu: false, players });
  const isPlaying = duel.phase === 'playing';

  const finishTurn = useCallback(() => setDuel((current) => endTurn(current)), []);

  const { secondsLeft } = useCountdown({
    durationSeconds: TURN_SECONDS,
    isRunning: isPlaying,
    onExpire: finishTurn,
    runKey: `turn-${duel.player}`,
  });

  const result = useMemo<GameResult | null>(() => {
    if (duel.phase !== 'finished') return null;
    const winner = winnerOf(duel);

    return {
      outcome: outcomeOf(winner),
      summary: winner
        ? t('play.mathDuel.finalScore', {
            first: duel.scores[1],
            name: names[winner],
            second: duel.scores[2],
          })
        : t('play.mathDuel.tieScore', { score: duel.scores[1] }),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the names of this moment, also when they change later
  }, [duel, t]);

  useMatchResult(result, onFinish);

  if (duel.phase === 'handover') {
    return (
      <div className={layout.stack}>
        <ScoreBoard
          cpu={{ label: names[2], score: duel.scores[2] }}
          middle={t('play.mathDuel.secondsLeft', { seconds: TURN_SECONDS })}
          you={{ label: names[1], score: duel.scores[1] }}
        />

        <PassScreen
          buttonLabel={t('play.mathDuel.start')}
          description={t('play.mathDuel.handover', { seconds: TURN_SECONDS })}
          onReady={() => setDuel((current) => startTurn(current))}
          title={t('play.mathDuel.getReady', { name: names[duel.player] })}
          tone={duel.player === 1 ? 'you' : 'cpu'}
        />
      </div>
    );
  }

  const { question } = duel;

  const spokenOperation: Record<Operation, string> = {
    add: t('play.mathDuel.spokenAdd'),
    divide: t('play.mathDuel.spokenDivide'),
    multiply: t('play.mathDuel.spokenMultiply'),
    subtract: t('play.mathDuel.spokenSubtract'),
  };

  const status = (() => {
    if (duel.phase === 'finished') {
      const winner = winnerOf(duel);

      return {
        text: winner ? t('play.mathDuel.winner', { name: names[winner] }) : t('play.mathDuel.tie'),
        tone: winner === 2 ? ('cpu' as const) : ('you' as const),
      };
    }

    const feedback = duel.lastAnswer;
    if (!feedback) return { text: t('play.mathDuel.prompt'), tone: 'neutral' as const };

    return feedback.isCorrect
      ? { text: t('play.mathDuel.correct', { points: feedback.points }), tone: 'success' as const }
      : { text: t('play.mathDuel.wrong', { answer: feedback.expected }), tone: 'danger' as const };
  })();

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{ active: isPlaying && duel.player === 2, label: names[2], score: duel.scores[2] }}
        middle={
          <span role="timer">{t('play.mathDuel.secondsLeft', { seconds: secondsLeft })}</span>
        }
        you={{ active: isPlaying && duel.player === 1, label: names[1], score: duel.scores[1] }}
      />

      <TimerBar
        durationMs={TURN_SECONDS * 1000}
        label={t('play.mathDuel.timerLabel')}
        runKey={`turn-${duel.player}`}
        running={isPlaying}
      />

      <div className={layout.prompt}>
        <p className={layout.promptTitle}>
          <span aria-hidden="true" className={styles.question}>
            {`${question.firstNumber} ${SYMBOLS[question.operation]} ${question.secondNumber}`}
          </span>

          <span className="visuallyHidden">
            {t('play.mathDuel.spokenQuestion', {
              first: question.firstNumber,
              operation: spokenOperation[question.operation],
              second: question.secondNumber,
            })}
          </span>
        </p>
      </div>

      <AnswerForm
        buttonLabel={t('play.mathDuel.answer')}
        disabled={!isPlaying}
        inputMode="numeric"
        inputRef={focusOnMount}
        label={t('play.mathDuel.inputLabel', { name: names[duel.player] })}
        onSubmit={(answer) => {
          const next = answerQuestion(duel, answer);
          setDuel(next);

          return next !== duel;
        }}
      />

      <StatusLine tone={status.tone}>{status.text}</StatusLine>
    </div>
  );
}

MathDuel.displayName = 'MathDuel';

export default MathDuel;
