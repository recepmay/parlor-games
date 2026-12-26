'use client';

import { useCallback, useMemo, useState } from 'react';

import type { GameProps, GameResult } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import TimerBar from '@/components/atoms/timer-bar/timer-bar';
import AnswerForm from '@/components/molecules/answer-form/answer-form';
import Button from '@/components/molecules/button/button';
import PassScreen from '@/components/molecules/pass-screen/pass-screen';
import { useLocalized, useT } from '@/libraries/contexts/i18n-context';
import { useCountdown } from '@/libraries/hooks/game/use-countdown';
import { useMatchResult } from '@/libraries/hooks/game/use-match-result';
import { useSideNames } from '@/libraries/hooks/game/use-side-names';
import { focusOnMount } from '@/libraries/utilities/browser/focus';
import { drawFresh } from '@/libraries/utilities/game/fresh-picks';
import { outcomeOf } from '@/libraries/utilities/game/two-player';
import englishContent from '@/locales/en/content/secret-sketch.json';
import layout from '@/styles/layout.module.scss';

import SecretSketchBoard from './components/secret-sketch-board';
import {
  createSecretSketch,
  currentWord,
  drawerOf,
  expireRound,
  guesserOf,
  nextRound,
  ROUNDS,
  SECONDS_BY_DIFFICULTY,
  showWord,
  startDrawing,
  submitGuess,
  winnerOf,
} from './secret-sketch.logic';
import styles from './secret-sketch.module.scss';

/** One entry for every language. Only this game downloads it. */
const CONTENT = { en: englishContent };

function SecretSketch({ difficulty, onFinish, players }: GameProps) {
  const { t } = useT();
  const secretSketch = useLocalized(CONTENT);

  const [game, setGame] = useState(() =>
    createSecretSketch(
      drawFresh(
        { keyOf: (word) => word, scope: `secret-sketch-${difficulty}` },
        secretSketch.words[difficulty],
        ROUNDS
      ),
      difficulty
    )
  );

  const [isWordPeeked, setIsWordPeeked] = useState(false);
  const names = useSideNames({ isAgainstCpu: false, players });
  const durationSeconds = SECONDS_BY_DIFFICULTY[difficulty];
  const isDrawing = game.phase === 'drawing';
  const drawer = drawerOf(game.roundIndex);
  const guesser = guesserOf(game.roundIndex);

  const expire = useCallback(() => setGame((current) => expireRound(current)), []);

  const { secondsLeft } = useCountdown({
    durationSeconds,
    isRunning: isDrawing,
    onExpire: expire,
    runKey: `round-${game.roundIndex}`,
  });

  const result = useMemo<GameResult | null>(() => {
    if (game.phase !== 'finished') return null;
    const winner = winnerOf(game);

    return {
      outcome: outcomeOf(winner),
      summary: t('play.secretSketch.finalScore', {
        first: game.scores[1],
        second: game.scores[2],
      }),
    };
  }, [game, t]);

  useMatchResult(result, onFinish);

  const scoreBoard = (
    <ScoreBoard
      cpu={{ active: isDrawing && guesser === 2, label: names[2], score: game.scores[2] }}
      middle={
        isDrawing ? (
          <span role="timer">{t('play.secretSketch.secondsLeft', { seconds: secondsLeft })}</span>
        ) : (
          t('play.secretSketch.roundOf', {
            round: Math.min(game.roundIndex + 1, ROUNDS),
            total: ROUNDS,
          })
        )
      }
      you={{ active: isDrawing && guesser === 1, label: names[1], score: game.scores[1] }}
    />
  );

  if (game.phase === 'handover') {
    return (
      <div className={layout.stack}>
        {scoreBoard}

        <PassScreen
          buttonLabel={t('play.secretSketch.imDrawing')}
          description={t('play.secretSketch.handover', {
            drawer: names[drawer],
            guesser: names[guesser],
          })}
          onReady={() => setGame((current) => showWord(current))}
          title={t('play.secretSketch.drawerTurn', { name: names[drawer] })}
          tone={drawer === 1 ? 'you' : 'cpu'}
        />
      </div>
    );
  }

  if (game.phase === 'reveal') {
    return (
      <div className={layout.stack}>
        {scoreBoard}

        <PassScreen
          buttonLabel={t('play.secretSketch.startDrawing')}
          description={t('play.secretSketch.revealHint', { seconds: durationSeconds })}
          onReady={() => {
            setIsWordPeeked(false);
            setGame((current) => startDrawing(current));
          }}
          title={t('play.secretSketch.yourWord', { word: currentWord(game) })}
          tone={drawer === 1 ? 'you' : 'cpu'}
        />
      </div>
    );
  }

  const summary = game.roundSummary;

  const status = (() => {
    if (game.phase === 'finished') {
      const winner = winnerOf(game);

      return {
        text: winner
          ? t('play.secretSketch.winner', { name: names[winner] })
          : t('play.secretSketch.tie'),
        tone: winner === 2 ? ('cpu' as const) : ('you' as const),
      };
    }

    if (summary?.isGuessed) {
      return {
        text: t('play.secretSketch.guessed', {
          drawer: names[drawer],
          drawerPoints: summary.drawerPoints,
          guesser: names[guesser],
          guesserPoints: summary.guesserPoints,
          word: summary.word,
        }),
        tone: 'success' as const,
      };
    }

    if (summary) {
      return {
        text: t('play.secretSketch.timeUp', { word: summary.word }),
        tone: 'danger' as const,
      };
    }

    return {
      text: t('play.secretSketch.drawing', { drawer: names[drawer], guesser: names[guesser] }),
      tone: drawer === 1 ? ('you' as const) : ('cpu' as const),
    };
  })();

  const isLastRound = game.roundIndex === ROUNDS - 1;

  return (
    <div className={layout.stack}>
      {scoreBoard}

      <TimerBar
        durationMs={durationSeconds * 1000}
        label={t('play.secretSketch.timerLabel')}
        runKey={`round-${game.roundIndex}`}
        running={isDrawing}
      />

      <SecretSketchBoard disabled={!isDrawing} key={game.roundIndex} />

      <div className={styles.drawerRow}>
        <Button
          aria-pressed={isWordPeeked}
          disabled={!isDrawing}
          onClick={() => setIsWordPeeked((current) => !current)}
          size="sm"
          variant="secondary"
        >
          {isWordPeeked ? t('play.secretSketch.hideWord') : t('play.secretSketch.peekWord')}
        </Button>

        {isWordPeeked && isDrawing && (
          <p className={styles.word}>
            {t('play.secretSketch.peekedWord', { word: currentWord(game) })}
          </p>
        )}
      </div>

      <AnswerForm
        buttonLabel={t('play.secretSketch.guess')}
        disabled={!isDrawing}
        inputRef={focusOnMount}
        label={t('play.secretSketch.guessLabel', { name: names[guesser] })}
        onSubmit={(guess) => {
          const judged = submitGuess(game, guess, secondsLeft);
          setGame(judged.state);

          return judged.outcome === 'correct';
        }}
      />

      <StatusLine tone={status.tone}>{status.text}</StatusLine>

      <div className={layout.actionSlot}>
        {game.phase === 'roundOver' && (
          <Button
            icon="next"
            onClick={() => setGame((current) => nextRound(current))}
            ref={focusOnMount}
            variant="accent"
          >
            {isLastRound ? t('play.secretSketch.seeResult') : t('play.secretSketch.nextRound')}
          </Button>
        )}
      </div>

      {game.guesses.length > 0 && (
        <p className={layout.hint}>
          {t('play.secretSketch.wrongGuesses', { guesses: game.guesses.join(', ') })}
        </p>
      )}
    </div>
  );
}

SecretSketch.displayName = 'SecretSketch';

export default SecretSketch;
