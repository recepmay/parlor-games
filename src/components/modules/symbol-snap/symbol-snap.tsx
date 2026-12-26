'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';

import type { Difficulty, GameProps, GameResult } from '@/types/game';

import StatusLine from '@/components/atoms/status-line/status-line';
import Button from '@/components/molecules/button/button';
import { useT } from '@/libraries/contexts/i18n-context';
import { useLater } from '@/libraries/hooks/browser/use-later';
import { useBestScore } from '@/libraries/hooks/game/use-best-score';
import { useMatchResult } from '@/libraries/hooks/game/use-match-result';
import { useSecondTick } from '@/libraries/hooks/game/use-second-tick';
import { playSound } from '@/libraries/utilities/browser/sounds';
import { freshSeed } from '@/libraries/utilities/game/seeded-random';
import layout from '@/styles/layout.module.scss';

import SymbolSnapScores from './components/symbol-snap-scores';
import SymbolSnapSetup from './components/symbol-snap-setup';
import SymbolSnapTable from './components/symbol-snap-table';
import {
  acknowledge,
  createGame,
  GAME_MODES,
  type GameMode,
  pickSymbol,
  PLAYER_LIMITS,
  SOLO_CLASSIC_GOAL,
  type SymbolSnapState,
  tick,
} from './symbol-snap.logic';
import styles from './symbol-snap.module.scss';
import { modeRules, statusFor, summarise } from './symbol-snap.texts';

const FEEDBACK_MILLISECONDS = 900;
const LOW_TIME_SECONDS = 5;
const SYMBOLS_PER_CARD: Readonly<Record<Difficulty, number>> = { easy: 4, hard: 8, medium: 6 };

function SymbolSnap({ difficulty, mode, onFinish, players }: GameProps) {
  const { t } = useT();
  const later = useLater();
  const isLocal = mode === 'local';

  const availableModes = GAME_MODES.filter(
    (entry) => isLocal || PLAYER_LIMITS[entry].minimum === 1
  );

  const [chosenMode, setChosenMode] = useState<GameMode>('classic');
  const [playerCount, setPlayerCount] = useState(2);
  const [game, setGame] = useState<null | SymbolSnapState>(null);
  const [isPaused, setIsPaused] = useState(false);
  const bestScore = useBestScore(isLocal ? undefined : `symbol-snap-${chosenMode}-${difficulty}`);
  const limits = PLAYER_LIMITS[chosenMode];

  const playersInGame = isLocal
    ? Math.min(limits.maximum, Math.max(limits.minimum, playerCount))
    : 1;

  const playerName = useCallback(
    (index: number): string =>
      isLocal
        ? players[index]?.name || t('play.symbolSnap.playerName', { number: index + 1 })
        : t('common.you'),
    [isLocal, players, t]
  );

  const start = () => {
    setGame(
      createGame({ difficulty, mode: chosenMode, playerCount: playersInGame, seed: freshSeed() })
    );
    setIsPaused(false);
  };

  // The clock: one tick a second while a turn is waiting for a pick.
  const phase = game?.phase;
  useSecondTick({
    isRunning: phase === 'playing' && !isPaused,
    onSecond: () => setGame((current) => (current ? tick(current) : current)),
  });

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
    if (lastFeedback) playSound(lastFeedback.outcome === 'match' ? 'match' : 'miss');
  }, [lastFeedback]);

  const result = useMemo<GameResult | null>(
    () => (game?.phase === 'finished' ? summarise(game, t, playerName) : null),
    [game, playerName, t]
  );

  useMatchResult(result, onFinish);
  const finishedGame = game?.phase === 'finished' ? game : null;
  useEffect(() => {
    if (!finishedGame) return;
    playSound('win');

    if (finishedGame.mode === 'classic' && finishedGame.players.length === 1) {
      bestScore.submit(finishedGame.players[0]?.score ?? 0);
    }
  }, [bestScore, finishedGame]);

  if (!game) {
    return (
      <SymbolSnapSetup
        availableModes={availableModes}
        chosenMode={chosenMode}
        onChooseMode={setChosenMode}
        onChoosePlayerCount={setPlayerCount}
        onStart={start}
        playerCount={isLocal && chosenMode === 'unwantedCard' ? playersInGame : null}
        symbolsPerCard={SYMBOLS_PER_CARD[difficulty]}
      />
    );
  }

  const isOver = game.phase === 'finished';
  const isCountingDown = game.phase === 'playing' && !isPaused;
  const status = statusFor(game, t, playerName);
  const isSolo = game.players.length === 1;

  return (
    <div className={layout.stack}>
      <SymbolSnapScores game={game} playerName={playerName} />

      <p
        className={`${styles.clock} ${isCountingDown && game.secondsLeft <= LOW_TIME_SECONDS ? styles.clockLow : ''}`}
        role="timer"
      >
        {isSolo
          ? t('play.symbolSnap.secondsLeft', { seconds: game.secondsLeft })
          : t('play.symbolSnap.turnSecondsLeft', {
              name: playerName(game.current),
              seconds: game.secondsLeft,
            })}
      </p>

      <SymbolSnapTable
        game={game}
        isPaused={isPaused}
        onPick={(owner, symbol) =>
          setGame((current) => (current ? pickSymbol(current, owner, symbol) : current))
        }
        playerName={playerName}
      />

      <StatusLine tone={status.tone}>{status.text}</StatusLine>

      <div className={styles.actions}>
        <Button
          disabled={isOver}
          icon={isPaused ? 'play' : undefined}
          onClick={() => setIsPaused((paused) => !paused)}
          variant="pause"
        >
          {isPaused ? t('play.symbolSnap.resume') : t('play.symbolSnap.pause')}
        </Button>

        <Button icon="restart" onClick={start} variant="restart">
          {t('play.symbolSnap.restart')}
        </Button>
      </div>

      <p className={layout.hint}>
        {isSolo && game.mode === 'classic'
          ? t('play.symbolSnap.soloGoalHint', { best: bestScore.best, goal: SOLO_CLASSIC_GOAL })
          : modeRules(game.mode, t)}
      </p>
    </div>
  );
}

SymbolSnap.displayName = 'SymbolSnap';

export default SymbolSnap;
