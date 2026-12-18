'use client';

import classNames from 'classnames';
import { type PointerEvent, useEffect, useMemo, useRef, useState } from 'react';

import type { GameProps, GameResult } from '@/types/game';

import SegmentedControl from '@/components/atoms/segmented-control/segmented-control';
import StatusLine from '@/components/atoms/status-line/status-line';
import Button from '@/components/molecules/button/button';
import { useT } from '@/libraries/contexts/i18n-context';
import { useMatchResult } from '@/libraries/hooks/use-match-result';
import { useWindowKey } from '@/libraries/hooks/use-window-key';
import { focusOnMount } from '@/libraries/utilities/focus';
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
} from './fastest-finger.logic';
import styles from './fastest-finger.module.scss';

const PLAYER_COUNT_STORAGE_KEY = 'parlor:fastest-finger:players';
/** A keyboard press and the click that follows it are one input, so a click this soon after is ignored. */
const DUPLICATE_INPUT_WINDOW_MILLISECONDS = 400;

/** The clock for reaction times, in milliseconds. */
const readClock = (): number => performance.now();
const PLAYER_COUNTS = Array.from(
  { length: MAX_PLAYERS - MIN_PLAYERS + 1 },
  (_, offset) => MIN_PLAYERS + offset
);

function FastestFinger({ onFinish }: GameProps) {
  const { t } = useT();
  const [playerCount, setPlayerCount] = useState(readStoredPlayerCount);
  const [game, setGame] = useState<FingerState | null>(null);
  const signalShownAt = useRef(0);
  const lastInputAt = useRef(-Infinity);

  const playerName = (player: PlayerIndex) =>
    t('play.fastestFinger.playerName', { number: player + 1 });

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
      headline: t('play.fastestFinger.winnerHeadline', {
        name: t('play.fastestFinger.playerName', { number: game.matchWinner + 1 }),
      }),
      outcome: 'win',
      summary: t('play.fastestFinger.summary', { scores: game.scores.join(' – ') }),
    };
  }, [game, t]);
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
          <h3 className={layout.promptTitle}>{t('play.fastestFinger.setupTitle')}</h3>
          <p className={layout.hint}>
            {t('play.fastestFinger.setupHint', { rounds: ROUNDS_TO_WIN })}
          </p>
        </div>
        <SegmentedControl
          label={t('play.fastestFinger.playersLabel')}
          layout="inline"
          onChange={(value) => setPlayerCount(Number(value))}
          options={PLAYER_COUNTS.map((count) => ({
            label: t('play.fastestFinger.playersOption', { count }),
            value: String(count),
          }))}
          value={String(playerCount)}
        />
        <Button icon="play" onClick={startMatch} ref={focusOnMount} size="lg" variant="accent">
          {t('play.fastestFinger.start')}
        </Button>
      </div>
    );
  }

  const isRoundOver = game.phase === 'roundOver';
  const canPress = game.phase === 'waiting' || game.phase === 'signal';
  const outcome = game.outcome;

  const panel = (() => {
    if (game.phase === 'waiting') {
      return { text: t('play.fastestFinger.panelWaiting'), tone: 'waiting' };
    }
    if (game.phase === 'signal')
      return { text: t('play.fastestFinger.panelSignal'), tone: 'signal' };
    if (outcome?.winner === null || outcome === null) {
      return { text: t('play.fastestFinger.panelVoid'), tone: 'over' };
    }
    return {
      text: t('play.fastestFinger.panelWinner', { name: playerName(outcome.winner ?? 0) }),
      tone: 'over',
    };
  })();

  const status = (() => {
    if (game.phase === 'waiting') {
      return {
        text:
          game.lockedOut.length > 0
            ? t('play.fastestFinger.statusEarly', {
                names: game.lockedOut.map(playerName).join(', '),
              })
            : t('play.fastestFinger.statusWaiting'),
        tone: game.lockedOut.length > 0 ? ('danger' as const) : ('neutral' as const),
      };
    }
    if (game.phase === 'signal')
      return { text: t('play.fastestFinger.statusSignal'), tone: 'success' as const };
    if (outcome && outcome.winner !== null) {
      return {
        text: t('play.fastestFinger.statusWon', {
          milliseconds: outcome.winnerMilliseconds ?? 0,
          name: playerName(outcome.winner),
        }),
        tone: 'success' as const,
      };
    }
    return { text: t('play.fastestFinger.statusVoid'), tone: 'danger' as const };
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
      <ol aria-label={t('play.fastestFinger.scoresLabel')} className={styles.scores}>
        {game.scores.map((score, player) => (
          <li className={classNames(styles.score, styles[`player${player}`])} key={player}>
            <span className={styles.scoreName}>{playerName(player)}</span>
            <span className={styles.scoreValue}>
              {t('play.fastestFinger.scoreValue', { score, total: ROUNDS_TO_WIN })}
            </span>
          </li>
        ))}
      </ol>

      <p className={classNames(styles.panel, styles[panel.tone])}>{panel.text}</p>

      <div
        aria-label={t('play.fastestFinger.buttonsLabel')}
        className={styles.buttons}
        data-count={game.playerCount}
        role="group"
      >
        {game.scores.map((_, player) => {
          const isLockedOut = game.lockedOut.includes(player);
          const isWinner = outcome?.winner === player;
          return (
            <button
              aria-label={t('play.fastestFinger.buttonLabel', {
                key: keyOf(player),
                name: playerName(player),
              })}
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
              <span className={styles.buttonName}>{playerName(player)}</span>
              <span aria-hidden="true" className={styles.buttonKey}>
                {isLockedOut
                  ? t('play.fastestFinger.tooEarly')
                  : t('play.fastestFinger.keyHint', { key: keyOf(player) })}
              </span>
            </button>
          );
        })}
      </div>

      <StatusLine tone={status.tone}>{status.text}</StatusLine>

      {isRoundOver && (
        <Button icon="next" onClick={nextRound} ref={focusOnMount} variant="accent">
          {outcome?.winner === null
            ? t('play.fastestFinger.retryRound')
            : t('play.fastestFinger.nextRound')}
        </Button>
      )}
    </div>
  );
}

FastestFinger.displayName = 'FastestFinger';

function readStoredPlayerCount(): number {
  try {
    const stored = Number(window.localStorage.getItem(PLAYER_COUNT_STORAGE_KEY));
    return stored >= MIN_PLAYERS && stored <= MAX_PLAYERS ? stored : MIN_PLAYERS;
  } catch {
    return MIN_PLAYERS;
  }
}

export default FastestFinger;
