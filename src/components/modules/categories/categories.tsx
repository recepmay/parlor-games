'use client';

import { useCallback, useMemo, useState } from 'react';

import type { GameProps, GameResult } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import TimerBar from '@/components/atoms/timer-bar/timer-bar';
import AnswerForm from '@/components/molecules/answer-form/answer-form';
import Button from '@/components/molecules/button/button';
import { COUNTRIES } from '@/libraries/constants/game-data/countries';
import { useLocalized, useT } from '@/libraries/contexts/i18n-context';
import { useCountdown } from '@/libraries/hooks/game/use-countdown';
import { useMatchResult } from '@/libraries/hooks/game/use-match-result';
import { useSideNames } from '@/libraries/hooks/game/use-side-names';
import { focusOnMount } from '@/libraries/utilities/browser/focus';
import { outcomeOf } from '@/libraries/utilities/game/two-player';
import englishContent from '@/locales/en/content/categories.json';
import layout from '@/styles/layout.module.scss';

import {
  advance,
  type AnswerCheck,
  buildRounds,
  type CategoriesState,
  type CategoryId,
  type CategoryItems,
  createCategories,
  exampleAnswers,
  giveUpRound,
  playerFor,
  SECONDS_BY_DIFFICULTY,
  SOLO_WIN_THRESHOLD,
  submitAnswer,
  winnerOf,
} from './categories.logic';

/** One entry for every language. Only this game downloads it. */
const CONTENT = { en: englishContent };

function Categories({ difficulty, mode, onFinish, players }: GameProps) {
  const { t } = useT();
  const categories = useLocalized(CONTENT);

  const items = useMemo<CategoryItems>(
    () => ({ ...categories, countries: COUNTRIES.map((country) => country.name) }),
    [categories]
  );

  const playMode = mode === 'local' ? 'local' : 'solo';

  const [game, setGame] = useState<CategoriesState>(() =>
    createCategories(buildRounds(items), playMode)
  );

  const [rejection, setRejection] = useState<AnswerCheck | null>(null);
  const secondsPerRound = SECONDS_BY_DIFFICULTY[difficulty];
  const names = useSideNames({ isAgainstCpu: false, players });
  const isAsking = game.phase === 'asking';
  const runKey = `round-${game.roundIndex}`;

  const timeUp = useCallback(() => setGame((current) => giveUpRound(current, 'timeout')), []);

  const { secondsLeft } = useCountdown({
    durationSeconds: secondsPerRound,
    isRunning: isAsking,
    onExpire: timeUp,
    runKey,
  });

  const result = useMemo<GameResult | null>(() => {
    if (game.phase !== 'finished') return null;

    if (game.mode === 'solo') {
      const valid = game.validAnswers[1];

      return {
        headline: t('play.categories.soloHeadline', { count: valid, total: game.rounds.length }),
        outcome: valid >= SOLO_WIN_THRESHOLD ? 'win' : 'lose',
        summary: t('play.categories.soloSummary', { score: game.scores[1] }),
      };
    }

    return {
      outcome: outcomeOf(winnerOf(game)),
      summary: t('play.categories.localSummary', { first: game.scores[1], second: game.scores[2] }),
    };
  }, [game, t]);

  useMatchResult(result, onFinish);

  const categoryNames: Record<CategoryId, string> = {
    animals: t('play.categories.animals'),
    countries: t('play.categories.countries'),
    food: t('play.categories.food'),
    professions: t('play.categories.professions'),
    sports: t('play.categories.sports'),
  };

  const rejectionMessages: Partial<Record<AnswerCheck, string>> = {
    unknown: t('play.categories.unknown'),
    'wrong-letter': t('play.categories.wrongLetter', {
      letter: game.rounds[game.roundIndex]?.letter ?? '',
    }),
  };

  const round = game.rounds[game.roundIndex];
  const isLocal = game.mode === 'local';
  const currentPlayer = playerFor(game.roundIndex, game.mode);
  const isDone = game.phase !== 'asking';

  const status = (() => {
    if (game.phase === 'finished' && isLocal) {
      const winner = winnerOf(game);

      return {
        text: winner
          ? t('play.categories.winner', { name: names[winner] })
          : t('play.categories.tie'),
        tone: winner === 2 ? ('cpu' as const) : ('you' as const),
      };
    }

    const lastAnswer = game.lastAnswer;

    if (lastAnswer?.kind === 'valid') {
      return {
        text: t('play.categories.valid', {
          answer: lastAnswer.answer ?? '',
          points: lastAnswer.points,
        }),
        tone: 'success' as const,
      };
    }

    if (lastAnswer && round) {
      return {
        text: t(
          lastAnswer.kind === 'passed' ? 'play.categories.passed' : 'play.categories.timeUp',
          {
            examples: exampleAnswers(round, items).join(', '),
          }
        ),
        tone: 'danger' as const,
      };
    }

    if (rejection && rejectionMessages[rejection]) {
      return { text: rejectionMessages[rejection] ?? '', tone: 'danger' as const };
    }

    return {
      text: isLocal
        ? t('play.categories.turn', { name: names[currentPlayer] })
        : t('play.categories.prompt'),
      tone: isLocal && currentPlayer === 2 ? ('cpu' as const) : ('you' as const),
    };
  })();

  const middle = (
    <span role="timer">{t('play.categories.secondsLeft', { seconds: secondsLeft })}</span>
  );

  const answeredCount = game.roundIndex + (isDone ? 1 : 0);

  return (
    <div className={layout.stack}>
      {isLocal ? (
        <ScoreBoard
          cpu={{ active: isAsking && currentPlayer === 2, label: names[2], score: game.scores[2] }}
          middle={middle}
          you={{ active: isAsking && currentPlayer === 1, label: names[1], score: game.scores[1] }}
        />
      ) : (
        <ScoreBoard
          cpu={{
            label: t('play.categories.correctLabel'),
            neutral: true,
            score: `${game.validAnswers[1]}/${answeredCount}`,
          }}
          middle={middle}
          you={{ label: t('play.categories.scoreLabel'), score: game.scores[1] }}
        />
      )}

      <TimerBar
        durationMs={secondsPerRound * 1000}
        label={t('play.categories.timerLabel')}
        runKey={runKey}
        running={isAsking}
      />

      {round && (
        <div className={layout.prompt}>
          <p className={layout.hint}>
            {t('play.categories.progress', {
              number: game.roundIndex + 1,
              total: game.rounds.length,
            })}
          </p>

          <h3 className={layout.promptTitle}>{categoryNames[round.categoryId]}</h3>

          <p className={layout.promptTitle}>
            {t('play.categories.startsWith', { letter: round.letter })}
          </p>
        </div>
      )}

      <AnswerForm
        buttonLabel={t('play.categories.answer')}
        disabled={isDone}
        inputRef={focusOnMount}
        label={t('play.categories.inputLabel', { name: names[currentPlayer] })}
        onSubmit={(answer) => {
          const attempt = submitAnswer(game, answer, secondsLeft, items);
          setRejection(attempt.check === 'ok' ? null : attempt.check);
          setGame(attempt.state);

          return attempt.check === 'ok';
        }}
      />

      <div>
        <Button
          disabled={isDone}
          onClick={() => setGame(giveUpRound(game, 'passed'))}
          size="sm"
          variant="ghost"
        >
          {t('play.categories.pass')}
        </Button>
      </div>

      <StatusLine tone={status.tone}>{status.text}</StatusLine>

      <div className={layout.actionSlot}>
        {game.phase === 'answered' && (
          <Button
            icon="next"
            onClick={() => {
              setRejection(null);
              setGame(advance(game));
            }}
            ref={focusOnMount}
            variant="accent"
          >
            {game.roundIndex === game.rounds.length - 1
              ? t('play.categories.seeResult')
              : t('play.categories.next')}
          </Button>
        )}
      </div>
    </div>
  );
}

Categories.displayName = 'Categories';

export default Categories;
