'use client';

import classNames from 'classnames';
import { useCallback, useMemo, useState } from 'react';

import type { GameResult, LevelGameProps } from '@/types/game';

import OptionButton, { type OptionState } from '@/components/atoms/option-button/option-button';
import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import TimerBar from '@/components/atoms/timer-bar/timer-bar';
import Button from '@/components/molecules/button/button';
import { useLocalized, useT } from '@/libraries/contexts/i18n-context';
import { useBestScore } from '@/libraries/hooks/game/use-best-score';
import { useCountdown } from '@/libraries/hooks/game/use-countdown';
import { useMatchResult } from '@/libraries/hooks/game/use-match-result';
import { focusOnMount } from '@/libraries/utilities/browser/focus';
import englishContent from '@/locales/en/content/true-or-false.json';
import layout from '@/styles/layout.module.scss';

import {
  advance,
  answerStatement,
  buildRound,
  createRound,
  parseStatements,
  type RoundState,
  SECONDS_BY_DIFFICULTY,
  STATEMENTS_PER_ROUND,
  WIN_THRESHOLD,
} from './true-or-false.logic';

/** One entry for every language. Only this game downloads it. */
const CONTENT = { en: englishContent };

function TrueOrFalse({ difficulty, onFinish }: LevelGameProps) {
  const { t } = useT();
  const trueOrFalse = useLocalized(CONTENT);

  const statementSet = useMemo(
    () => parseStatements(trueOrFalse.statements),
    [trueOrFalse.statements]
  );

  const [game, setGame] = useState<null | RoundState>(null);
  const { best, submit } = useBestScore('true-or-false-streak');
  const secondsPerStatement = SECONDS_BY_DIFFICULTY[difficulty];
  const isAsking = game?.phase === 'asking';
  const runKey = `statement-${game?.statementIndex ?? 0}`;

  const choose = useCallback(
    (choice: boolean | null, secondsLeft: number) =>
      setGame((current) => {
        if (!current) return current;
        const next = answerStatement(current, choice, secondsLeft);
        submit(next.bestStreak);

        return next;
      }),
    [submit]
  );

  const timeUp = useCallback(() => choose(null, 0), [choose]);

  const { secondsLeft } = useCountdown({
    durationSeconds: secondsPerStatement,
    isRunning: isAsking,
    onExpire: timeUp,
    runKey,
  });

  const result = useMemo<GameResult | null>(() => {
    if (game?.phase !== 'finished') return null;

    return {
      headline: t('play.trueOrFalse.headline', {
        correct: game.correctCount,
        total: game.statements.length,
      }),
      outcome: game.correctCount >= WIN_THRESHOLD ? 'win' : 'lose',
      summary: t('play.trueOrFalse.summary', { score: game.score, streak: game.bestStreak }),
    };
  }, [game, t]);

  useMatchResult(result, onFinish);

  if (!game) {
    return (
      <div className={layout.stack}>
        <p className={layout.hint}>
          {t('play.trueOrFalse.setupHint', {
            count: STATEMENTS_PER_ROUND,
            seconds: secondsPerStatement,
          })}
        </p>

        {best > 0 && (
          <p className={layout.hint}>{t('play.trueOrFalse.bestEver', { streak: best })}</p>
        )}

        <Button
          icon="play"
          onClick={() => setGame(createRound(buildRound(statementSet, difficulty)))}
          ref={focusOnMount}
          variant="start"
        >
          {t('play.trueOrFalse.start')}
        </Button>
      </div>
    );
  }

  const current = game.statements[game.statementIndex];
  const hasAnswered = game.phase !== 'asking';

  const stateOf = (value: boolean): OptionState => {
    if (!current || !game.lastAnswer) return 'idle';
    if (value === current.isTrue) return 'correct';

    return game.lastAnswer.choice === value ? 'wrong' : 'dim';
  };

  const status = (() => {
    const lastAnswer = game.lastAnswer;
    if (!lastAnswer) return { text: t('play.trueOrFalse.prompt'), tone: 'neutral' as const };

    if (lastAnswer.isCorrect) {
      return {
        text:
          game.streak > 1
            ? t('play.trueOrFalse.correctStreak', {
                points: lastAnswer.points,
                streak: game.streak,
              })
            : t('play.trueOrFalse.correct', { points: lastAnswer.points }),
        tone: 'success' as const,
      };
    }

    return {
      text: lastAnswer.choice === null ? t('play.trueOrFalse.timeUp') : t('play.trueOrFalse.wrong'),
      tone: 'danger' as const,
    };
  })();

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{ label: t('play.trueOrFalse.streakLabel'), neutral: true, score: game.streak }}
        middle={
          <span role="timer">{t('play.trueOrFalse.secondsLeft', { seconds: secondsLeft })}</span>
        }
        you={{ label: t('play.trueOrFalse.scoreLabel'), score: game.score }}
      />

      <TimerBar
        durationMs={secondsPerStatement * 1000}
        label={t('play.trueOrFalse.timerLabel')}
        runKey={runKey}
        running={isAsking}
      />

      {current && (
        <>
          <div className={classNames(layout.prompt, layout.promptRoom)}>
            <p className={layout.hint}>
              {t('play.trueOrFalse.progress', {
                number: game.statementIndex + 1,
                total: game.statements.length,
              })}
            </p>

            <h3 className={layout.promptTitle}>{current.statement}</h3>
          </div>

          <div className={layout.options}>
            <OptionButton
              disabled={hasAnswered}
              onClick={() => choose(true, secondsLeft)}
              state={stateOf(true)}
            >
              {t('play.trueOrFalse.true')}
            </OptionButton>

            <OptionButton
              disabled={hasAnswered}
              onClick={() => choose(false, secondsLeft)}
              state={stateOf(false)}
            >
              {t('play.trueOrFalse.false')}
            </OptionButton>
          </div>
        </>
      )}

      <StatusLine tone={status.tone}>{status.text}</StatusLine>

      {/* The explanation joins the round info beside the game, so the game itself never changes size. */}
      {game.lastAnswer && current && <StatusLine>{current.explanation}</StatusLine>}

      <div className={layout.actionSlot}>
        {game.phase === 'answered' && (
          <Button
            icon="next"
            onClick={() => setGame(advance(game))}
            ref={focusOnMount}
            variant="accent"
          >
            {game.statementIndex === game.statements.length - 1
              ? t('play.trueOrFalse.seeResult')
              : t('play.trueOrFalse.next')}
          </Button>
        )}
      </div>
    </div>
  );
}

TrueOrFalse.displayName = 'TrueOrFalse';

export default TrueOrFalse;
