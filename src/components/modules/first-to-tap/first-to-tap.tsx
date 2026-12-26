'use client';

import classNames from 'classnames';
import { type PointerEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';

import type { GameProps, GameResult } from '@/types/game';

import SegmentedControl from '@/components/atoms/segmented-control/segmented-control';
import StatusLine from '@/components/atoms/status-line/status-line';
import Button from '@/components/molecules/button/button';
import { useT } from '@/libraries/contexts/i18n-context';
import { useWindowKey } from '@/libraries/hooks/browser/use-window-key';
import { useMatchResult } from '@/libraries/hooks/game/use-match-result';
import { focusOnMount } from '@/libraries/utilities/browser/focus';
import layout from '@/styles/layout.module.scss';

import {
  createMatch,
  type FingerState,
  keyOf,
  MAX_PLAYERS,
  MIN_PLAYERS,
  playerForKey,
  type PlayerIndex,
  pressButton,
  ROUNDS_TO_WIN,
  showSignal,
  startRound,
} from './first-to-tap.logic';
import styles from './first-to-tap.module.scss';

const PLAYER_COUNT_STORAGE_KEY = 'bentolino:first-to-tap:players';

/** A keyboard press and the click that follows it are one input, so a click this soon after is ignored. */
const DUPLICATE_INPUT_WINDOW_MILLISECONDS = 400;

/** The clock for reaction times, in milliseconds. */
const readClock = (): number => performance.now();

const PLAYER_COUNTS = Array.from(
  { length: MAX_PLAYERS - MIN_PLAYERS + 1 },
  (_, offset) => MIN_PLAYERS + offset
);

function FirstToTap({ onFinish, players }: GameProps) {
  const { t } = useT();
  const [playerCount, setPlayerCount] = useState(readStoredPlayerCount);
  const [game, setGame] = useState<FingerState | null>(null);
  const signalShownAt = useRef(0);
  const lastInputAt = useRef(-Infinity);

  // Two of them can have a name of their own. More people can play this one.
  const playerName = useCallback(
    (player: PlayerIndex) =>
      players[player]?.name || t('play.firstToTap.playerName', { number: player + 1 }),
    [players, t]
  );

  // The random countdown. Leaving the waiting phase cancels it, so a restart or closing the game leaves no timer behind.
  const phase = game?.phase;
  const waitMilliseconds = game?.waitMilliseconds;
  useEffect(() => {
    if (phase !== 'waiting' || waitMilliseconds === undefined) return;

    const timer = window.setTimeout(() => {
      signalShownAt.current = performance.now();
      setGame((current) => (current ? showSignal(current) : current));
    }, waitMilliseconds);

    return () => window.clearTimeout(timer);
  }, [phase, waitMilliseconds]);

  const result = useMemo<GameResult | null>(() => {
    if (!game || game.phase !== 'finished' || game.matchWinner === null) return null;

    return {
      headline: t('play.firstToTap.winnerHeadline', {
        name: playerName(game.matchWinner),
      }),
      outcome: 'win',
      summary: t('play.firstToTap.summary', { scores: game.scores.join(' – ') }),
      winnerPosition: game.matchWinner,
    };
  }, [game, playerName, t]);

  useMatchResult(result, onFinish);

  const press = (player: PlayerIndex) => {
    lastInputAt.current = performance.now();
    setGame((current) =>
      current ? pressButton(current, player, performance.now() - signalShownAt.current) : current
    );
  };

  useWindowKey(
    'keydown',
    (event) => {
      if (!game || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      const player = playerForKey(event.key, game.playerCount);
      if (player === null) return;
      event.preventDefault();
      press(player);
    },
    { enabled: game?.phase === 'waiting' || game?.phase === 'signal' }
  );

  const startMatch = () => {
    try {
      window.localStorage.setItem(PLAYER_COUNT_STORAGE_KEY, String(playerCount));
    } catch {
      // The choice is only remembered for this visit.
    }

    setGame(startRound(createMatch(playerCount), Math.random()));
  };

  const nextRound = () =>
    setGame((current) => (current ? startRound(current, Math.random()) : current));

  if (!game) {
    return (
      <div className={layout.stack}>
        <div className={layout.prompt}>
          <h3 className={layout.promptTitle}>{t('play.firstToTap.setupTitle')}</h3>

          <p className={layout.hint}>{t('play.firstToTap.setupHint', { rounds: ROUNDS_TO_WIN })}</p>
        </div>

        <SegmentedControl
          label={t('play.firstToTap.playersLabel')}
          layout="inline"
          onChange={(value) => setPlayerCount(Number(value))}
          options={PLAYER_COUNTS.map((count) => ({
            label: t('play.firstToTap.playersOption', { count }),
            value: String(count),
          }))}
          value={String(playerCount)}
        />

        <Button icon="play" onClick={startMatch} ref={focusOnMount} size="lg" variant="start">
          {t('play.firstToTap.start')}
        </Button>
      </div>
    );
  }

  const isRoundOver = game.phase === 'roundOver';
  const canPress = game.phase === 'waiting' || game.phase === 'signal';
  const outcome = game.outcome;

  const panel = (() => {
    if (game.phase === 'waiting') {
      return { text: t('play.firstToTap.panelWaiting'), tone: 'waiting' };
    }

    if (game.phase === 'signal') return { text: t('play.firstToTap.panelSignal'), tone: 'signal' };

    if (outcome?.winner === null || outcome === null) {
      return { text: t('play.firstToTap.panelVoid'), tone: 'over' };
    }

    return {
      text: t('play.firstToTap.panelWinner', { name: playerName(outcome.winner ?? 0) }),
      tone: 'over',
    };
  })();

  const status = (() => {
    if (game.phase === 'waiting') {
      return {
        text:
          game.lockedOut.length > 0
            ? t('play.firstToTap.statusEarly', {
                names: game.lockedOut.map(playerName).join(', '),
              })
            : t('play.firstToTap.statusWaiting'),
        tone: game.lockedOut.length > 0 ? ('danger' as const) : ('neutral' as const),
      };
    }

    if (game.phase === 'signal')
      return { text: t('play.firstToTap.statusSignal'), tone: 'success' as const };

    if (outcome && outcome.winner !== null) {
      return {
        text: t('play.firstToTap.statusWon', {
          milliseconds: outcome.winnerMilliseconds ?? 0,
          name: playerName(outcome.winner),
        }),
        tone: 'success' as const,
      };
    }

    return { text: t('play.firstToTap.statusVoid'), tone: 'danger' as const };
  })();

  const handlePointerDown = (event: PointerEvent<HTMLButtonElement>, player: PlayerIndex) => {
    if (event.button !== 0) return;
    press(player);
  };

  const handleClick = (player: PlayerIndex) => {
    if (readClock() - lastInputAt.current < DUPLICATE_INPUT_WINDOW_MILLISECONDS) return;
    press(player);
  };

  return (
    <div className={layout.stack}>
      <ol aria-label={t('play.firstToTap.scoresLabel')} className={styles.scores}>
        {game.scores.map((score, player) => (
          <li className={classNames(styles.score, styles[`player${player}`])} key={player}>
            <span className={styles.scoreName}>{playerName(player)}</span>

            <span className={styles.scoreValue}>
              {t('play.firstToTap.scoreValue', { score, total: ROUNDS_TO_WIN })}
            </span>
          </li>
        ))}
      </ol>

      <p className={classNames(styles.panel, styles[panel.tone])}>{panel.text}</p>

      <div
        aria-label={t('play.firstToTap.buttonsLabel')}
        className={styles.buttons}
        data-count={game.playerCount}
        role="group"
      >
        {game.scores.map((_, player) => {
          const isLockedOut = game.lockedOut.includes(player);
          const isWinner = outcome?.winner === player;

          return (
            <button
              className={classNames(
                styles.button,
                styles[`player${player}`],
                isLockedOut && styles.lockedOut,
                isWinner && styles.winner
              )}
              disabled={!canPress || isLockedOut}
              key={player}
              onClick={() => handleClick(player)}
              onPointerDown={(event) => handlePointerDown(event, player)}
              type="button"
            >
              {/* eslint-disable react/jsx-newline -- the space keeps the name and the key apart for screen readers */}
              <span className={styles.buttonName}>{playerName(player)}</span>{' '}
              <span className={classNames(styles.buttonKey, !isLockedOut && styles.keyName)}>
                {isLockedOut
                  ? t('play.firstToTap.tooEarly')
                  : t('play.firstToTap.keyHint', { key: keyOf(player) })}
              </span>
              {/* eslint-enable react/jsx-newline */}
            </button>
          );
        })}
      </div>

      <StatusLine tone={status.tone}>{status.text}</StatusLine>

      <div className={layout.actionSlot}>
        {isRoundOver && (
          <Button icon="next" onClick={nextRound} ref={focusOnMount} variant="accent">
            {outcome?.winner === null
              ? t('play.firstToTap.retryRound')
              : t('play.firstToTap.nextRound')}
          </Button>
        )}
      </div>
    </div>
  );
}

FirstToTap.displayName = 'FirstToTap';

function readStoredPlayerCount(): number {
  try {
    const stored = Number(window.localStorage.getItem(PLAYER_COUNT_STORAGE_KEY));

    return stored >= MIN_PLAYERS && stored <= MAX_PLAYERS ? stored : MIN_PLAYERS;
  } catch {
    return MIN_PLAYERS;
  }
}

export default FirstToTap;
