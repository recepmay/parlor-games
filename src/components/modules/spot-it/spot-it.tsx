'use client';

import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';

import type { GameProps, GameResult } from '@/types/game';

import StatusLine from '@/components/atoms/status-line/status-line';
import Button from '@/components/molecules/button/button';
import { useT } from '@/libraries/contexts/i18n-context';
import { useBestScore } from '@/libraries/hooks/use-best-score';
import { useLater } from '@/libraries/hooks/use-later';
import { useMatchResult } from '@/libraries/hooks/use-match-result';
import { focusOnMount } from '@/libraries/utilities/focus';
import { freshSeed } from '@/libraries/utilities/seeded-random';
import layout from '@/styles/layout.module.scss';

import SpotCard from './spot-card';
import SpotItTutorial from './spot-it-tutorial';
import {
  accuracyOf,
  acknowledge,
  createGame,
  GAME_MODES,
  type GameMode,
  interactiveOwners,
  type Owner,
  pickSymbol,
  PLAYER_LIMITS,
  type SpotItState,
  tick,
  topOf,
} from './spot-it.logic';
import styles from './spot-it.module.scss';
import { createSoundPlayer, type SoundName, type SoundPlayer } from './spot-it.sound';

const ONE_SECOND_MILLISECONDS = 1000;
const FEEDBACK_MILLISECONDS = 900;
const LOW_TIME_SECONDS = 5;
const SOUND_KEY = 'parlor:spot-it:sound';
const TUTORIAL_KEY = 'parlor:spot-it:tutorial-seen';

const readFlag = (key: string): boolean => {
  try {
    return window.localStorage.getItem(key) === 'yes';
  } catch {
    return false;
  }
};
const writeFlag = (key: string, value: boolean) => {
  try {
    window.localStorage.setItem(key, value ? 'yes' : 'no');
  } catch {
    // Private mode: the choice only lasts for this visit.
  }
};

function SpotIt({ difficulty, mode, onFinish }: GameProps) {
  const { t } = useT();
  const later = useLater();
  const modeLabelId = useId();
  const isLocal = mode === 'local';
  const availableModes = GAME_MODES.filter(
    (entry) => isLocal || PLAYER_LIMITS[entry].minimum === 1
  );

  const [chosenMode, setChosenMode] = useState<GameMode>('classic');
  const [playerCount, setPlayerCount] = useState(2);
  const [game, setGame] = useState<null | SpotItState>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [isTutorialOpen, setIsTutorialOpen] = useState(() => !readFlag(TUTORIAL_KEY));
  const [isSoundOn, setIsSoundOn] = useState(() => readFlag(SOUND_KEY));
  const sound = useRef<null | SoundPlayer>(null);
  const bestScore = useBestScore(isLocal ? undefined : `spot-it-${chosenMode}-${difficulty}`);
  const limits = PLAYER_LIMITS[chosenMode];
  const playersInGame = isLocal
    ? Math.min(limits.maximum, Math.max(limits.minimum, playerCount))
    : 1;

  const playerName = useCallback(
    (index: number): string =>
      isLocal ? t('play.spotIt.playerName', { number: index + 1 }) : t('common.you'),
    [isLocal, t]
  );

  // The sound setting is read when a sound is played, so that changing it never replays a sound.
  const isSoundOnRef = useRef(isSoundOn);
  const play = useCallback((name: SoundName) => {
    if (!isSoundOnRef.current) return;
    sound.current ??= createSoundPlayer();
    sound.current.play(name);
  }, []);
  useEffect(() => () => sound.current?.close(), []);

  const start = () => {
    setGame(
      createGame({ difficulty, mode: chosenMode, playerCount: playersInGame, seed: freshSeed() })
    );
    setIsPaused(false);
  };

  // The clock: one tick a second while a turn is waiting for a pick.
  const phase = game?.phase;
  useEffect(() => {
    if (phase !== 'playing' || isPaused) return;
    const timer = setInterval(
      () => setGame((current) => (current ? tick(current) : current)),
      ONE_SECOND_MILLISECONDS
    );
    return () => clearInterval(timer);
  }, [isPaused, phase]);

  // After a turn the result is shown for a moment, and then play goes on.
  useEffect(() => {
    if (phase !== 'feedback' || isPaused) return;
    return later(
      () => setGame((current) => (current ? acknowledge(current) : current)),
      FEEDBACK_MILLISECONDS
    );
  }, [isPaused, later, phase]);

  const lastFeedback = game?.feedback ?? null;
  useEffect(() => {
    if (lastFeedback) play(lastFeedback.outcome === 'match' ? 'match' : 'miss');
  }, [lastFeedback, play]);

  const result = useMemo<GameResult | null>(
    () => (game?.phase === 'finished' ? summarise(game, t, playerName) : null),
    [game, playerName, t]
  );
  useMatchResult(result, onFinish);
  const finishedGame = game?.phase === 'finished' ? game : null;
  useEffect(() => {
    if (!finishedGame) return;
    play('finish');
    if (finishedGame.mode === 'classic' && finishedGame.players.length === 1) {
      bestScore.submit(finishedGame.players[0]?.score ?? 0);
    }
  }, [bestScore, finishedGame, play]);

  const toggleSound = () => {
    const next = !isSoundOn;
    isSoundOnRef.current = next;
    setIsSoundOn(next);
    writeFlag(SOUND_KEY, next);
  };
  const dismissTutorial = () => {
    setIsTutorialOpen(false);
    writeFlag(TUTORIAL_KEY, true);
  };

  const soundButton = (
    <Button aria-pressed={isSoundOn} onClick={toggleSound} variant="ghost">
      {isSoundOn ? t('play.spotIt.soundOn') : t('play.spotIt.soundOff')}
    </Button>
  );

  if (!game) {
    return (
      <div className={layout.stack}>
        {isTutorialOpen ? (
          <SpotItTutorial onDismiss={dismissTutorial} />
        ) : (
          <Button onClick={() => setIsTutorialOpen(true)} variant="ghost">
            {t('play.spotIt.showTutorial')}
          </Button>
        )}
        <div aria-labelledby={modeLabelId} className={styles.modes} role="group">
          <h3 className={styles.heading} id={modeLabelId}>
            {t('play.spotIt.chooseMode')}
          </h3>
          {availableModes.map((entry) => (
            <button
              aria-pressed={chosenMode === entry}
              className={styles.modeButton}
              key={entry}
              onClick={() => setChosenMode(entry)}
              type="button"
            >
              <span className={styles.modeName}>{modeName(entry, t)}</span>
              <span className={styles.modeRules}>{modeRules(entry, t)}</span>
            </button>
          ))}
        </div>
        {isLocal && chosenMode === 'poisonedGift' ? (
          <div className={styles.counter}>
            <span>{t('play.spotIt.players')}</span>
            {[2, 3, 4].map((count) => (
              <Button
                aria-pressed={playersInGame === count}
                key={count}
                onClick={() => setPlayerCount(count)}
                variant={playersInGame === count ? 'primary' : 'secondary'}
              >
                {count}
              </Button>
            ))}
          </div>
        ) : null}
        <p className={layout.hint}>
          {t('play.spotIt.setupHint', { symbols: symbolsOn(difficulty) })}
        </p>
        <div className={styles.actions}>
          <Button onClick={start} ref={focusOnMount} variant="accent">
            {t('play.spotIt.start')}
          </Button>
          {soundButton}
        </div>
      </div>
    );
  }

  const seed = game.layoutSeed;
  const feedback = game.feedback;
  const isOver = game.phase === 'finished';
  const isCountingDown = game.phase === 'playing' && !isPaused;
  const owners = new Set<Owner>(interactiveOwners(game));
  // Cards are shown as they were when the turn was played while the result is on show.
  const shownCentre = feedback ? feedback.centre : game.centre;
  const shownTop = (index: number): null | number =>
    feedback
      ? (feedback.tops[index] ?? null)
      : topOf(game.players[index] as SpotItState['players'][number]);
  const highlight = (owner: Owner) =>
    feedback && feedback.pair.includes(owner) ? feedback.correctSymbol : null;
  const mistake = (owner: Owner) =>
    feedback && feedback.outcome === 'miss' && feedback.pickedOwner === owner
      ? feedback.pickedSymbol
      : null;
  const handlePick = (owner: Owner) => (symbol: number) =>
    setGame((current) => (current ? pickSymbol(current, owner, symbol) : current));
  const cardFor = (owner: Owner, card: null | number, label: string, size: 'large' | 'small') =>
    card === null ? null : (
      <div className={styles.seat} key={String(owner)}>
        <SpotCard
          card={card}
          correctSymbol={highlight(owner)}
          deck={game.deck}
          hidden={isPaused}
          label={label}
          onPick={owners.has(owner) ? handlePick(owner) : undefined}
          seed={seed}
          size={size}
          wrongSymbol={mistake(owner)}
        />
      </div>
    );

  const status = statusFor(game, t, playerName);
  const isSolo = game.players.length === 1;

  return (
    <div className={layout.stack}>
      <ul aria-label={t('play.spotIt.scoreLabel')} className={styles.scores}>
        {game.players.map((player, index) => (
          <li
            aria-current={game.current === index && !isOver ? 'true' : undefined}
            className={`${styles.score} ${game.current === index && !isOver ? styles.activeScore : ''}`}
            key={index}
          >
            <span className={styles.scoreName}>{playerName(index)}</span>
            <span className={styles.scoreValue}>
              {game.mode === 'classic'
                ? t('play.spotIt.pointsValue', { points: player.score })
                : t('play.spotIt.cardsValue', { cards: player.stack.length })}
            </span>
            {game.mode === 'classic' ? (
              <span className={styles.scoreDetail}>
                {t('play.spotIt.streakValue', {
                  accuracy: accuracyOf(player),
                  streak: player.bestStreak,
                })}
              </span>
            ) : null}
          </li>
        ))}
      </ul>

      <p
        className={`${styles.clock} ${isCountingDown && game.secondsLeft <= LOW_TIME_SECONDS ? styles.clockLow : ''}`}
        role="timer"
      >
        {isSolo
          ? t('play.spotIt.secondsLeft', { seconds: game.secondsLeft })
          : t('play.spotIt.turnSecondsLeft', {
              name: playerName(game.current),
              seconds: game.secondsLeft,
            })}
      </p>

      <div className={styles.table}>
        {game.mode === 'hotPotato' ? (
          <div className={styles.row}>
            {game.players.map((_, index) =>
              cardFor(
                index,
                shownTop(index),
                t('play.spotIt.playerCard', { name: playerName(index) }),
                'large'
              )
            )}
          </div>
        ) : null}

        {game.mode === 'classic' || game.mode === 'tower' || game.mode === 'well' ? (
          <>
            {cardFor('centre', shownCentre, t('play.spotIt.centreCard'), 'large')}
            <div className={styles.row}>
              {game.players.map((_, index) =>
                index === game.current || game.mode !== 'classic'
                  ? cardFor(
                      index,
                      shownTop(index),
                      t('play.spotIt.playerCard', { name: playerName(index) }),
                      'large'
                    )
                  : null
              )}
            </div>
          </>
        ) : null}

        {game.mode === 'poisonedGift' ? (
          <>
            {cardFor('centre', shownCentre, t('play.spotIt.giftCard'), 'large')}
            <div className={styles.row}>
              {game.players.map((_, index) =>
                index === (feedback?.player ?? game.current)
                  ? null
                  : cardFor(
                      index,
                      shownTop(index),
                      t('play.spotIt.playerCard', { name: playerName(index) }),
                      'small'
                    )
              )}
            </div>
          </>
        ) : null}
      </div>

      <StatusLine tone={status.tone}>{status.text}</StatusLine>

      <div className={styles.actions}>
        <Button
          disabled={isOver}
          icon={isPaused ? 'play' : undefined}
          onClick={() => setIsPaused((paused) => !paused)}
          variant="secondary"
        >
          {isPaused ? t('play.spotIt.resume') : t('play.spotIt.pause')}
        </Button>
        <Button icon="restart" onClick={start} variant="ghost">
          {t('play.spotIt.restart')}
        </Button>
        {soundButton}
      </div>
      <p className={layout.hint}>
        {isSolo && game.mode === 'classic'
          ? t('play.spotIt.bestHint', { best: bestScore.best })
          : modeRules(game.mode, t)}
      </p>
    </div>
  );
}

const symbolsOn = (difficulty: GameProps['difficulty']): number =>
  ({ easy: 4, hard: 8, medium: 6 })[difficulty];

type Translate = ReturnType<typeof useT>['t'];

function modeName(mode: GameMode, t: Translate): string {
  switch (mode) {
    case 'classic':
      return t('play.spotIt.classicName');
    case 'hotPotato':
      return t('play.spotIt.hotPotatoName');
    case 'poisonedGift':
      return t('play.spotIt.poisonedGiftName');
    case 'tower':
      return t('play.spotIt.towerName');
    case 'well':
      return t('play.spotIt.wellName');
  }
}

function modeRules(mode: GameMode, t: Translate): string {
  switch (mode) {
    case 'classic':
      return t('play.spotIt.classicRules');
    case 'hotPotato':
      return t('play.spotIt.hotPotatoRules');
    case 'poisonedGift':
      return t('play.spotIt.poisonedGiftRules');
    case 'tower':
      return t('play.spotIt.towerRules');
    case 'well':
      return t('play.spotIt.wellRules');
  }
}

function statusFor(game: SpotItState, t: Translate, playerName: (index: number) => string) {
  const feedback = game.feedback;
  if (feedback) {
    const name = playerName(feedback.player);
    if (feedback.outcome === 'match')
      return { text: t('play.spotIt.matched', { name }), tone: 'success' as const };
    if (feedback.outcome === 'timeout')
      return { text: t('play.spotIt.timedOut', { name }), tone: 'danger' as const };
    return { text: t('play.spotIt.missed', { name }), tone: 'danger' as const };
  }
  switch (game.mode) {
    case 'classic':
      return {
        text: t('play.spotIt.promptClassic', { name: playerName(game.current) }),
        tone: 'neutral' as const,
      };
    case 'hotPotato':
      return {
        text: t('play.spotIt.promptHotPotato', { name: playerName(game.current) }),
        tone: 'neutral' as const,
      };
    case 'poisonedGift':
      return {
        text: t('play.spotIt.promptGift', { name: playerName(game.current) }),
        tone: 'neutral' as const,
      };
    default:
      return {
        text: t('play.spotIt.promptStack', { name: playerName(game.current) }),
        tone: 'neutral' as const,
      };
  }
}

function summarise(
  game: SpotItState,
  t: Translate,
  playerName: (index: number) => string
): GameResult {
  if (game.players.length === 1) {
    const player = game.players[0] as SpotItState['players'][number];
    if (game.mode === 'classic') {
      return {
        headline: t('play.spotIt.soloClassicHeadline'),
        outcome: 'win',
        summary: t('play.spotIt.soloClassicSummary', {
          accuracy: accuracyOf(player),
          score: player.score,
          streak: player.bestStreak,
        }),
      };
    }
    const cleared = game.winners.length > 0;
    return {
      headline: cleared
        ? t('play.spotIt.soloClearedHeadline')
        : t('play.spotIt.soloTimeUpHeadline'),
      outcome: cleared ? 'win' : 'lose',
      summary: t('play.spotIt.soloStackSummary', { cards: player.stack.length }),
    };
  }
  const detail = game.players.map((player, index) =>
    game.mode === 'classic'
      ? `${playerName(index)} ${player.score}`
      : `${playerName(index)} ${player.stack.length}`
  );
  const summary = t(
    game.mode === 'classic' ? 'play.spotIt.pointsSummary' : 'play.spotIt.cardsSummary',
    {
      scores: detail.join(', '),
    }
  );
  if (game.winners.length === 1) {
    const winner = game.winners[0] as number;
    return {
      headline: t('play.spotIt.winnerHeadline', { name: playerName(winner) }),
      outcome: winner === 0 ? 'win' : 'lose',
      summary,
    };
  }
  return {
    headline:
      game.winners.length === game.players.length || game.winners.length === 0
        ? t('play.spotIt.tieHeadline')
        : t('play.spotIt.sharedWinHeadline', { names: game.winners.map(playerName).join(', ') }),
    outcome: 'draw',
    summary,
  };
}

SpotIt.displayName = 'SpotIt';

export default SpotIt;
