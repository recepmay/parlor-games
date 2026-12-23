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
import { useCountdown } from '@/libraries/hooks/use-countdown';
import { useMatchResult } from '@/libraries/hooks/use-match-result';
import { focusOnMount } from '@/libraries/utilities/focus';
import { drawFresh } from '@/libraries/utilities/fresh-picks';
import { outcomeOf, type Player } from '@/libraries/utilities/two-player';
import englishContent from '@/locales/en/content/quick-draw.json';
import layout from '@/styles/layout.module.scss';

import QuickDrawBoard from './quick-draw-board';
import {
  createQuickDraw,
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
} from './quick-draw.logic';
import styles from './quick-draw.module.scss';

/** One entry for every language. Only this game downloads it. */
const CONTENT = { en: englishContent };

function QuickDraw({ difficulty, onFinish }: GameProps) {
  const { t } = useT();
  const quickDraw = useLocalized(CONTENT);
  const [game, setGame] = useState(() =>
    createQuickDraw(
      drawFresh(
        { keyOf: (word) => word, scope: `quick-draw-${difficulty}` },
        quickDraw.words[difficulty],
        ROUNDS
      ),
      difficulty
    )
  );
  const [isWordPeeked, setIsWordPeeked] = useState(false);
  const names: Record<Player, string> = { 1: t('common.player1'), 2: t('common.player2') };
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
      summary: t('play.quickDraw.finalScore', {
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
          <span role="timer">{t('play.quickDraw.secondsLeft', { seconds: secondsLeft })}</span>
        ) : (
          t('play.quickDraw.roundOf', {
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
          buttonLabel={t('play.quickDraw.imDrawing')}
          description={t('play.quickDraw.handover', {
            drawer: names[drawer],
            guesser: names[guesser],
          })}
          onReady={() => setGame((current) => showWord(current))}
          title={t('play.quickDraw.drawerTurn', { name: names[drawer] })}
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
          buttonLabel={t('play.quickDraw.startDrawing')}
          description={t('play.quickDraw.revealHint', { seconds: durationSeconds })}
          onReady={() => {
            setIsWordPeeked(false);
            setGame((current) => startDrawing(current));
          }}
          title={t('play.quickDraw.yourWord', { word: currentWord(game) })}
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
          ? t('play.quickDraw.winner', { name: names[winner] })
          : t('play.quickDraw.tie'),
        tone: winner === 2 ? ('cpu' as const) : ('you' as const),
      };
    }
    if (summary?.isGuessed) {
      return {
        text: t('play.quickDraw.guessed', {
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
      return { text: t('play.quickDraw.timeUp', { word: summary.word }), tone: 'danger' as const };
    }
    return {
      text: t('play.quickDraw.drawing', { drawer: names[drawer], guesser: names[guesser] }),
      tone: drawer === 1 ? ('you' as const) : ('cpu' as const),
    };
  })();

  const isLastRound = game.roundIndex === ROUNDS - 1;

  return (
    <div className={layout.stack}>
      {scoreBoard}
      <TimerBar
        durationMs={durationSeconds * 1000}
        label={t('play.quickDraw.timerLabel')}
        runKey={`round-${game.roundIndex}`}
        running={isDrawing}
      />

      <QuickDrawBoard disabled={!isDrawing} key={game.roundIndex} />

      <div className={styles.drawerRow}>
        <Button
          aria-pressed={isWordPeeked}
          disabled={!isDrawing}
          onClick={() => setIsWordPeeked((current) => !current)}
          size="sm"
          variant="secondary"
        >
          {isWordPeeked ? t('play.quickDraw.hideWord') : t('play.quickDraw.peekWord')}
        </Button>
        {isWordPeeked && isDrawing && (
          <p className={styles.word}>
            {t('play.quickDraw.peekedWord', { word: currentWord(game) })}
          </p>
        )}
      </div>

      <AnswerForm
        buttonLabel={t('play.quickDraw.guess')}
        disabled={!isDrawing}
        inputRef={focusOnMount}
        label={t('play.quickDraw.guessLabel', { name: names[guesser] })}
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
            {isLastRound ? t('play.quickDraw.seeResult') : t('play.quickDraw.nextRound')}
          </Button>
        )}
      </div>

      {game.guesses.length > 0 && (
        <p className={layout.hint}>
          {t('play.quickDraw.wrongGuesses', { guesses: game.guesses.join(', ') })}
        </p>
      )}
    </div>
  );
}

QuickDraw.displayName = 'QuickDraw';

export default QuickDraw;
