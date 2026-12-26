'use client';

import classNames from 'classnames';
import { useCallback, useMemo, useState } from 'react';

import type { GameProps, GameResult } from '@/types/game';

import OptionButton, { type OptionState } from '@/components/atoms/option-button/option-button';
import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import TimerBar from '@/components/atoms/timer-bar/timer-bar';
import Button from '@/components/molecules/button/button';
import { useLocalized, useT } from '@/libraries/contexts/i18n-context';
import { useCountdown } from '@/libraries/hooks/game/use-countdown';
import { useMatchResult } from '@/libraries/hooks/game/use-match-result';
import { focusOnMount } from '@/libraries/utilities/browser/focus';
import englishContent from '@/locales/en/content/odd-one-out.json';
import layout from '@/styles/layout.module.scss';

import OddShape from './components/odd-shape';
import {
  advance,
  answerQuestion,
  averageResponseSeconds,
  buildQuestions,
  type ChallengeKind,
  createRun,
  type NumberRule,
  type OddQuestion,
  parseGroups,
  type RunState,
  SECONDS_BY_DIFFICULTY,
  type Shape,
  type ShapeColour,
  type VisualDifference,
  type VisualSpec,
  WIN_THRESHOLD,
} from './odd-one-out.logic';
import styles from './odd-one-out.module.scss';

/** One entry for every language. Only this game downloads it. */
const CONTENT = { en: englishContent };

function OddOneOut({ difficulty, onFinish }: GameProps) {
  const { t } = useT();
  const oddOneOut = useLocalized(CONTENT);
  const groups = useMemo(() => parseGroups(oddOneOut.groups), [oddOneOut.groups]);
  const [game, setGame] = useState<RunState>(() => createRun(buildQuestions(groups, difficulty)));
  const secondsPerQuestion = SECONDS_BY_DIFFICULTY[difficulty];
  const isAsking = game.phase === 'asking';
  const runKey = `question-${game.questionIndex}`;

  const timeUp = useCallback(
    () => setGame((current) => answerQuestion(current, null, 0, secondsPerQuestion)),
    [secondsPerQuestion]
  );

  const { secondsLeft } = useCountdown({
    durationSeconds: secondsPerQuestion,
    isRunning: isAsking,
    onExpire: timeUp,
    runKey,
  });

  const result = useMemo<GameResult | null>(() => {
    if (game.phase !== 'finished') return null;

    return {
      headline: t('play.oddOneOut.headline', {
        correct: game.correctCount,
        total: game.questions.length,
      }),
      outcome: game.correctCount >= WIN_THRESHOLD ? 'win' : 'lose',
      summary: t('play.oddOneOut.summary', {
        score: game.score,
        seconds: averageResponseSeconds(game),
      }),
    };
  }, [game, t]);

  useMatchResult(result, onFinish);

  const question = game.questions[game.questionIndex];
  if (!question) return null;
  const hasAnswered = game.phase !== 'asking';

  const kindNames: Record<ChallengeKind, string> = {
    number: t('play.oddOneOut.kindNumber'),
    visual: t('play.oddOneOut.kindVisual'),
    word: t('play.oddOneOut.kindWord'),
  };

  const shapeNames: Record<Shape, string> = {
    circle: t('play.oddOneOut.shapeCircle'),
    diamond: t('play.oddOneOut.shapeDiamond'),
    hexagon: t('play.oddOneOut.shapeHexagon'),
    square: t('play.oddOneOut.shapeSquare'),
    star: t('play.oddOneOut.shapeStar'),
    triangle: t('play.oddOneOut.shapeTriangle'),
  };

  const colourNames: Record<ShapeColour, string> = {
    blue: t('play.oddOneOut.colourBlue'),
    green: t('play.oddOneOut.colourGreen'),
    orange: t('play.oddOneOut.colourOrange'),
    purple: t('play.oddOneOut.colourPurple'),
    red: t('play.oddOneOut.colourRed'),
  };

  const ruleExplanations: Record<NumberRule, string> = {
    even: t('play.oddOneOut.ruleEven'),
    multipleOfFive: t('play.oddOneOut.ruleMultipleOfFive'),
    multipleOfSeven: t('play.oddOneOut.ruleMultipleOfSeven'),
    multipleOfThree: t('play.oddOneOut.ruleMultipleOfThree'),
    odd: t('play.oddOneOut.ruleOdd'),
    palindrome: t('play.oddOneOut.rulePalindrome'),
    prime: t('play.oddOneOut.rulePrime'),
    square: t('play.oddOneOut.ruleSquare'),
  };

  const differenceExplanations: Record<VisualDifference, string> = {
    colour: t('play.oddOneOut.differenceColour'),
    shape: t('play.oddOneOut.differenceShape'),
    size: t('play.oddOneOut.differenceSize'),
  };

  const describeVisual = (visual: VisualSpec) =>
    t(visual.size === 'small' ? 'play.oddOneOut.visualNameSmall' : 'play.oddOneOut.visualName', {
      colour: colourNames[visual.colour],
      shape: shapeNames[visual.shape],
    });

  const explain = (current: OddQuestion): string => {
    const odd = current.options[current.oddIndex];

    if (current.reason.kind === 'word') {
      return t('play.oddOneOut.explainWord', {
        group: current.reason.groupName,
        odd: odd?.label ?? '',
        oddGroup: current.reason.oddGroupName,
      });
    }

    if (current.reason.kind === 'number') return ruleExplanations[current.reason.rule];

    return differenceExplanations[current.reason.difference];
  };

  const stateOf = (index: number): OptionState => {
    if (!game.lastAnswer) return 'idle';
    if (index === question.oddIndex) return 'correct';

    return index === game.lastAnswer.selectedIndex ? 'wrong' : 'dim';
  };

  const status = (() => {
    const lastAnswer = game.lastAnswer;
    if (!lastAnswer) return { text: t('play.oddOneOut.prompt'), tone: 'neutral' as const };

    if (lastAnswer.isCorrect) {
      return {
        text: t('play.oddOneOut.correct', {
          points: lastAnswer.points,
          seconds: lastAnswer.responseSeconds,
        }),
        tone: 'success' as const,
      };
    }

    return {
      text:
        lastAnswer.selectedIndex === null ? t('play.oddOneOut.timeUp') : t('play.oddOneOut.wrong'),
      tone: 'danger' as const,
    };
  })();

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{
          label: t('play.oddOneOut.correctLabel'),
          neutral: true,
          score: `${game.correctCount}/${game.answeredCount}`,
        }}
        middle={
          <span role="timer">{t('play.oddOneOut.secondsLeft', { seconds: secondsLeft })}</span>
        }
        you={{ label: t('play.oddOneOut.scoreLabel'), score: game.score }}
      />

      <TimerBar
        durationMs={secondsPerQuestion * 1000}
        label={t('play.oddOneOut.timerLabel')}
        runKey={runKey}
        running={isAsking}
      />

      <div className={layout.prompt}>
        <p className={layout.hint}>
          {t('play.oddOneOut.progress', {
            kind: kindNames[question.kind],
            number: game.questionIndex + 1,
            total: game.questions.length,
          })}
        </p>

        <h3 className={layout.promptTitle}>{t('play.oddOneOut.question')}</h3>
      </div>

      <div
        aria-label={t('play.oddOneOut.optionsLabel')}
        className={question.kind === 'visual' ? styles.visualGrid : styles.wordGrid}
        role="group"
      >
        {question.options.map((option, index) =>
          option.visual ? (
            <button
              aria-label={t('play.oddOneOut.itemLabel', {
                description: describeVisual(option.visual),
                number: index + 1,
              })}
              className={classNames(styles.visualOption, styles[stateOf(index)])}
              disabled={hasAnswered}
              key={index}
              onClick={() => setGame(answerQuestion(game, index, secondsLeft, secondsPerQuestion))}
              type="button"
            >
              <OddShape spec={option.visual} />
            </button>
          ) : (
            <OptionButton
              disabled={hasAnswered}
              key={option.label}
              onClick={() => setGame(answerQuestion(game, index, secondsLeft, secondsPerQuestion))}
              state={stateOf(index)}
            >
              {option.label}
            </OptionButton>
          )
        )}
      </div>

      <StatusLine tone={status.tone}>{status.text}</StatusLine>

      {/* The explanation joins the round info beside the game, so the game itself never changes size. */}
      {game.lastAnswer && <StatusLine>{explain(question)}</StatusLine>}

      <div className={layout.actionSlot}>
        {game.phase === 'answered' && (
          <Button
            icon="next"
            onClick={() => setGame(advance(game))}
            ref={focusOnMount}
            variant="accent"
          >
            {game.questionIndex === game.questions.length - 1
              ? t('play.oddOneOut.seeResult')
              : t('play.oddOneOut.next')}
          </Button>
        )}
      </div>
    </div>
  );
}

OddOneOut.displayName = 'OddOneOut';

export default OddOneOut;
