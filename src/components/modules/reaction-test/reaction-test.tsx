'use client';

import classNames from 'classnames';
import { type KeyboardEvent, type PointerEvent, useEffect, useMemo, useRef, useState } from 'react';

import type { GameProps, GameResult } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import Button from '@/components/molecules/button/button';
import { useT } from '@/libraries/contexts/i18n-context';
import { useBestTime } from '@/libraries/hooks/game/use-best-time';
import { useMatchResult } from '@/libraries/hooks/game/use-match-result';
import { useSideNames } from '@/libraries/hooks/game/use-side-names';
import { focusOnMount } from '@/libraries/utilities/browser/focus';
import { outcomeOf, type Player } from '@/libraries/utilities/game/two-player';
import layout from '@/styles/layout.module.scss';

import {
  type Attempt,
  createGame,
  currentRound,
  isSoloWin,
  PENALTY_MILLISECONDS,
  press,
  type ReactionState,
  showSignal,
  startRound,
  summarise,
  winnerOf,
} from './reaction-test.logic';
import styles from './reaction-test.module.scss';

/** A keyboard press and the click that follows it are one input, so a click this soon after is ignored. */
const DUPLICATE_INPUT_WINDOW_MILLISECONDS = 400;
const PRESS_KEYS = [' ', 'Enter'];

function ReactionTest({ difficulty, mode, onFinish, players }: GameProps) {
  const { t } = useT();
  const playMode = mode === 'local' ? 'local' : 'solo';
  const isLocal = playMode === 'local';
  const [game, setGame] = useState<ReactionState>(() => createGame(playMode));
  const signalShownAt = useRef(0);
  const lastInputAt = useRef(-Infinity);
  const average = useBestTime(isLocal ? undefined : 'reaction-test:average');
  const single = useBestTime(isLocal ? undefined : 'reaction-test:single');
  const names = useSideNames({ isAgainstCpu: false, players });

  // The wait before the signal. Leaving the waiting phase (a false start, a restart, closing the game) cancels it.
  useEffect(() => {
    if (game.phase !== 'waiting') return;

    const timer = window.setTimeout(() => {
      signalShownAt.current = performance.now();
      setGame(showSignal);
    }, game.waitMilliseconds);

    return () => window.clearTimeout(timer);
  }, [game.phase, game.waitMilliseconds]);

  const result = useMemo<GameResult | null>(() => {
    if (game.phase !== 'finished') return null;
    const summaries = { 1: summarise(game.attempts[1]), 2: summarise(game.attempts[2]) };

    if (isLocal) {
      return {
        outcome: outcomeOf(winnerOf(game)),
        summary: t('play.reactionTest.localSummary', {
          first: summaries[1].averageMilliseconds ?? 0,
          second: summaries[2].averageMilliseconds ?? 0,
        }),
      };
    }

    // Nobody has a best time after nothing but false starts.
    const bestTime =
      summaries[1].bestMilliseconds === null
        ? t('play.reactionTest.noTime')
        : t('play.reactionTest.attemptValid', {
            milliseconds: summaries[1].bestMilliseconds,
          });

    return {
      headline: t('play.reactionTest.soloHeadline', {
        average: summaries[1].averageMilliseconds ?? 0,
      }),
      outcome: isSoloWin(game, difficulty) ? 'win' : 'lose',
      summary: t('play.reactionTest.soloSummary', {
        best: bestTime,
        falseStarts: summaries[1].falseStarts,
      }),
    };
  }, [difficulty, game, isLocal, t]);

  useMatchResult(result, onFinish);

  const handlePress = () => {
    lastInputAt.current = performance.now();

    if (game.phase === 'idle' || game.phase === 'shown') {
      setGame(startRound(game, Math.random()));

      return;
    }

    if (game.phase !== 'waiting' && game.phase !== 'signal') return;
    const next = press(game, performance.now() - signalShownAt.current);
    setGame(next);

    if (next.phase === 'finished' && !isLocal) {
      const summary = summarise(next.attempts[1]);
      if (summary.averageMilliseconds !== null) average.submit(summary.averageMilliseconds);
      if (summary.bestMilliseconds !== null) single.submit(summary.bestMilliseconds);
    }
  };

  const handlePointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0) return;
    handlePress();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (!PRESS_KEYS.includes(event.key) || event.repeat) return;
    event.preventDefault();
    handlePress();
  };

  // Assistive technology activates a button with a click only. A click right after a press is a duplicate.
  const handleClick = () => {
    if (performance.now() - lastInputAt.current < DUPLICATE_INPUT_WINDOW_MILLISECONDS) return;
    handlePress();
  };

  const describeAttempt = (attempt: Attempt) =>
    attempt.kind === 'valid'
      ? t('play.reactionTest.attemptValid', { milliseconds: attempt.milliseconds })
      : t('play.reactionTest.attemptEarly', { penalty: PENALTY_MILLISECONDS });

  const shown = game.lastAttempt;

  const pad = (() => {
    if (game.phase === 'waiting') {
      return { hint: t('play.reactionTest.hintWaiting'), text: t('play.reactionTest.padWaiting') };
    }

    if (game.phase === 'signal') {
      return { hint: t('play.reactionTest.hintSignal'), text: t('play.reactionTest.padSignal') };
    }

    if ((game.phase === 'shown' || game.phase === 'finished') && shown) {
      return {
        hint:
          game.phase === 'finished'
            ? t('play.reactionTest.hintFinished')
            : t('play.reactionTest.hintNext'),
        text:
          shown.attempt.kind === 'valid'
            ? t('play.reactionTest.padResult', { milliseconds: shown.attempt.milliseconds })
            : t('play.reactionTest.padEarly'),
      };
    }

    return { hint: t('play.reactionTest.hintIdle'), text: t('play.reactionTest.padIdle') };
  })();

  const status = (() => {
    if (game.phase === 'waiting')
      return { text: t('play.reactionTest.statusWaiting'), tone: 'danger' as const };
    if (game.phase === 'signal')
      return { text: t('play.reactionTest.statusSignal'), tone: 'success' as const };

    if (shown) {
      const who = isLocal ? `${names[shown.player]}: ` : '';

      return {
        text: `${who}${describeAttempt(shown.attempt)}`,
        tone: shown.attempt.kind === 'valid' ? ('success' as const) : ('danger' as const),
      };
    }

    return {
      text: isLocal
        ? t('play.reactionTest.statusTurn', { name: names[game.player] })
        : t('play.reactionTest.statusIdle'),
      tone: 'neutral' as const,
    };
  })();

  const averageOf = (player: Player) => summarise(game.attempts[player]).averageMilliseconds;

  // The unit sits in the label, so that the number stays short enough for a narrow screen.
  const format = (milliseconds: null | number) =>
    milliseconds === null ? t('play.reactionTest.none') : milliseconds;

  const inMilliseconds = (label: string) => t('play.reactionTest.inMilliseconds', { label });

  const scoreBoard = isLocal ? (
    <ScoreBoard
      cpu={{
        active: game.phase !== 'finished' && game.player === 2,
        label: inMilliseconds(names[2]),
        score: format(averageOf(2)),
      }}
      middle={t('play.reactionTest.roundOf', {
        round: currentRound(game),
        total: game.roundsPerPlayer,
      })}
      you={{
        active: game.phase !== 'finished' && game.player === 1,
        label: inMilliseconds(names[1]),
        score: format(averageOf(1)),
      }}
    />
  ) : (
    <ScoreBoard
      cpu={{
        label: inMilliseconds(t('play.reactionTest.averageLabel')),
        neutral: true,
        score: format(averageOf(1)),
      }}
      middle={t('play.reactionTest.roundOf', {
        round: currentRound(game),
        total: game.roundsPerPlayer,
      })}
      you={{
        label: inMilliseconds(t('play.reactionTest.bestLabel')),
        score: format(summarise(game.attempts[1]).bestMilliseconds),
      }}
    />
  );

  const history = ([1, 2] as const).flatMap((player) =>
    game.attempts[player].map((attempt, index) => ({ attempt, index, player }))
  );

  return (
    <div className={layout.stack}>
      {scoreBoard}

      <button
        className={classNames(styles.pad, styles[game.phase])}
        disabled={game.phase === 'finished'}
        onClick={handleClick}
        onKeyDown={handleKeyDown}
        onPointerDown={handlePointerDown}
        ref={game.phase === 'idle' ? focusOnMount : undefined}
        type="button"
      >
        <span className={styles.padText}>{pad.text}</span>

        <span className={styles.padHint}>{pad.hint}</span>
      </button>

      <StatusLine tone={status.tone}>{status.text}</StatusLine>

      {/* Above the list, so that it stays where it is while the list grows. */}
      <div className={layout.actionSlot}>
        {game.phase === 'shown' && (
          <Button
            icon="next"
            onClick={() => setGame(startRound(game, Math.random()))}
            variant="accent"
          >
            {t('play.reactionTest.nextRound')}
          </Button>
        )}
      </div>

      {history.length > 0 && (
        <ol aria-label={t('play.reactionTest.historyLabel')} className={styles.history}>
          {history.map(({ attempt, index, player }) => (
            <li
              className={classNames(styles.historyItem, attempt.kind === 'early' && styles.early)}
              key={`${player}-${index}`}
            >
              <span className={styles.historyRound}>
                {isLocal
                  ? t('play.reactionTest.historyPlayer', { name: names[player], round: index + 1 })
                  : t('play.reactionTest.historyRound', { round: index + 1 })}
              </span>

              <span>{describeAttempt(attempt)}</span>
            </li>
          ))}
        </ol>
      )}

      {!isLocal && (average.best !== null || single.best !== null) && (
        <p className={layout.hint}>
          {t('play.reactionTest.records', {
            average: average.best ?? 0,
            single: single.best ?? 0,
          })}
        </p>
      )}
    </div>
  );
}

ReactionTest.displayName = 'ReactionTest';

export default ReactionTest;
