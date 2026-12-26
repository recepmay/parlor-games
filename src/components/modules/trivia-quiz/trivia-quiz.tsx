'use client';

import classNames from 'classnames';
import { useCallback, useMemo, useState } from 'react';

import type { GameResult, LevelGameProps } from '@/types/game';

import OptionButton, { type OptionState } from '@/components/atoms/option-button/option-button';
import ScoreBoard from '@/components/atoms/score-board/score-board';
import SegmentedControl from '@/components/atoms/segmented-control/segmented-control';
import SettingsSlot from '@/components/atoms/settings-slot/settings-slot';
import StatusLine from '@/components/atoms/status-line/status-line';
import TimerBar from '@/components/atoms/timer-bar/timer-bar';
import Button from '@/components/molecules/button/button';
import { useLocalized, useT } from '@/libraries/contexts/i18n-context';
import { useCountdown } from '@/libraries/hooks/game/use-countdown';
import { useMatchResult } from '@/libraries/hooks/game/use-match-result';
import { useSideNames } from '@/libraries/hooks/game/use-side-names';
import { focusOnMount } from '@/libraries/utilities/browser/focus';
import { outcomeOf } from '@/libraries/utilities/game/two-player';
import englishContent from '@/locales/en/content/trivia-quiz.json';
import layout from '@/styles/layout.module.scss';

import {
  advance,
  answerQuestion,
  buildQuiz,
  type CategoryChoice,
  createTrivia,
  parseQuestions,
  playerFor,
  QUESTIONS_PER_QUIZ,
  SECONDS_BY_DIFFICULTY,
  SOLO_WIN_THRESHOLD,
  TRIVIA_CATEGORIES,
  type TriviaCategory,
  type TriviaState,
  winnerOf,
} from './trivia-quiz.logic';

/** One entry for every language. Only this game downloads it. */
const CONTENT = { en: englishContent };

function TriviaQuiz({ difficulty, mode, onFinish, players }: LevelGameProps) {
  const { t } = useT();
  const triviaQuiz = useLocalized(CONTENT);
  const questionSet = useMemo(() => parseQuestions(triviaQuiz.questions), [triviaQuiz.questions]);
  const [category, setCategory] = useState<CategoryChoice>('all');
  const [game, setGame] = useState<null | TriviaState>(null);
  const playMode = mode === 'local' ? 'local' : 'solo';
  const secondsPerQuestion = SECONDS_BY_DIFFICULTY[difficulty];
  const names = useSideNames({ isAgainstCpu: false, players });
  const isAsking = game?.phase === 'asking';

  const runKey = `question-${game?.questionIndex ?? 0}`;

  const timeUp = useCallback(
    () => setGame((current) => (current ? answerQuestion(current, null, 0) : current)),
    []
  );

  const { secondsLeft } = useCountdown({
    durationSeconds: secondsPerQuestion,
    isRunning: isAsking,
    onExpire: timeUp,
    runKey,
  });

  const result = useMemo<GameResult | null>(() => {
    if (game?.phase !== 'finished') return null;

    if (game.mode === 'solo') {
      const correct = game.correctAnswers[1];

      return {
        headline: t('play.triviaQuiz.soloHeadline', {
          correct,
          total: game.questions.length,
        }),
        outcome: correct >= SOLO_WIN_THRESHOLD ? 'win' : 'lose',
        summary: t('play.triviaQuiz.soloSummary', { score: game.scores[1] }),
      };
    }

    const winner = winnerOf(game);

    return {
      outcome: outcomeOf(winner),
      summary: t('play.triviaQuiz.localSummary', { first: game.scores[1], second: game.scores[2] }),
    };
  }, [game, t]);

  useMatchResult(result, onFinish);

  const categoryNames: Record<TriviaCategory, string> = {
    culture: t('play.triviaQuiz.categoryCulture'),
    geography: t('play.triviaQuiz.categoryGeography'),
    history: t('play.triviaQuiz.categoryHistory'),
    nature: t('play.triviaQuiz.categoryNature'),
    science: t('play.triviaQuiz.categoryScience'),
    sport: t('play.triviaQuiz.categorySport'),
    technology: t('play.triviaQuiz.categoryTechnology'),
  };

  if (!game) {
    const options = [
      { label: t('play.triviaQuiz.categoryAll'), value: 'all' as const },
      ...TRIVIA_CATEGORIES.map((value) => ({ label: categoryNames[value], value })),
    ];

    return (
      <div className={layout.stack}>
        <SettingsSlot>
          <SegmentedControl
            label={t('play.triviaQuiz.categoryLabel')}
            onChange={setCategory}
            options={options}
            value={category}
          />
        </SettingsSlot>

        <p className={layout.hint}>
          {t('play.triviaQuiz.setupHint', {
            count: QUESTIONS_PER_QUIZ,
            seconds: secondsPerQuestion,
          })}
        </p>

        <Button
          icon="play"
          onClick={() =>
            setGame(createTrivia(buildQuiz(questionSet, category, difficulty), playMode))
          }
          ref={focusOnMount}
          variant="start"
        >
          {t('play.triviaQuiz.start')}
        </Button>
      </div>
    );
  }

  const question = game.questions[game.questionIndex];
  const currentPlayer = playerFor(game.questionIndex, game.mode);
  const isLocal = game.mode === 'local';
  const answered = game.phase === 'answered' || game.phase === 'finished';
  const answeredCount = game.questionIndex + (answered ? 1 : 0);

  const stateOf = (index: number): OptionState => {
    if (!question || !game.lastAnswer) return 'idle';
    if (index === question.correctIndex) return 'correct';

    return index === game.lastAnswer.selectedIndex ? 'wrong' : 'dim';
  };

  const status = (() => {
    if (game.phase === 'finished' && game.mode === 'local') {
      const winner = winnerOf(game);

      return {
        text: winner
          ? t('play.triviaQuiz.winner', { name: names[winner] })
          : t('play.triviaQuiz.tie'),
        tone: winner === 2 ? ('cpu' as const) : ('you' as const),
      };
    }

    const lastAnswer = game.lastAnswer;

    if (!lastAnswer) {
      return {
        text: isLocal
          ? t('play.triviaQuiz.turn', { name: names[currentPlayer] })
          : t('play.triviaQuiz.prompt'),
        tone: isLocal && currentPlayer === 2 ? ('cpu' as const) : ('you' as const),
      };
    }

    if (lastAnswer.isCorrect) {
      return {
        text: t('play.triviaQuiz.correct', { points: lastAnswer.points }),
        tone: 'success' as const,
      };
    }

    return {
      text:
        lastAnswer.selectedIndex === null
          ? t('play.triviaQuiz.timeUp')
          : t('play.triviaQuiz.wrong'),
      tone: 'danger' as const,
    };
  })();

  const scoreBoard = isLocal ? (
    <ScoreBoard
      cpu={{ active: isAsking && currentPlayer === 2, label: names[2], score: game.scores[2] }}
      middle={
        <span role="timer">{t('play.triviaQuiz.secondsLeft', { seconds: secondsLeft })}</span>
      }
      you={{ active: isAsking && currentPlayer === 1, label: names[1], score: game.scores[1] }}
    />
  ) : (
    <ScoreBoard
      cpu={{
        label: t('play.triviaQuiz.correctLabel'),
        neutral: true,
        score: `${game.correctAnswers[1]}/${answeredCount}`,
      }}
      middle={
        <span role="timer">{t('play.triviaQuiz.secondsLeft', { seconds: secondsLeft })}</span>
      }
      you={{ label: t('play.triviaQuiz.scoreLabel'), score: game.scores[1] }}
    />
  );

  return (
    <div className={layout.stack}>
      {scoreBoard}

      <TimerBar
        durationMs={secondsPerQuestion * 1000}
        label={t('play.triviaQuiz.timerLabel')}
        runKey={runKey}
        running={isAsking}
      />

      {question && (
        <>
          <div className={classNames(layout.prompt, layout.promptRoom)}>
            <p className={layout.hint}>
              {t('play.triviaQuiz.progress', {
                category: categoryNames[question.category],
                number: game.questionIndex + 1,
                total: game.questions.length,
              })}
            </p>

            <h3 className={layout.promptTitle}>{question.prompt}</h3>
          </div>

          <div className={layout.options}>
            {question.options.map((option, index) => (
              <OptionButton
                disabled={game.phase !== 'asking'}
                key={option}
                onClick={() => setGame(answerQuestion(game, index, secondsLeft))}
                state={stateOf(index)}
              >
                {option}
              </OptionButton>
            ))}
          </div>
        </>
      )}

      <StatusLine tone={status.tone}>{status.text}</StatusLine>

      {/* The explanation joins the round info beside the game, so the game itself never changes size. */}
      {game.lastAnswer && question && <StatusLine>{question.explanation}</StatusLine>}

      <div className={layout.actionSlot}>
        {game.phase === 'answered' && (
          <Button
            icon="next"
            onClick={() => setGame(advance(game))}
            ref={focusOnMount}
            variant="accent"
          >
            {game.questionIndex === game.questions.length - 1
              ? t('play.triviaQuiz.seeResult')
              : t('play.triviaQuiz.next')}
          </Button>
        )}
      </div>
    </div>
  );
}

TriviaQuiz.displayName = 'TriviaQuiz';

export default TriviaQuiz;
