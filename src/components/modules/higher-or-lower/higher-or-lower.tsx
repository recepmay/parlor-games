'use client';

import { useCallback, useMemo, useState } from 'react';

import type { GameProps, GameResult } from '@/types/game';

import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import Button from '@/components/molecules/button/button';
import PlayingCard from '@/components/molecules/playing-card/playing-card';
import { useT } from '@/libraries/contexts/i18n-context';
import { useBestScore } from '@/libraries/hooks/game/use-best-score';
import { useMatchResult } from '@/libraries/hooks/game/use-match-result';
import { useSideNames } from '@/libraries/hooks/game/use-side-names';
import { rankLabel } from '@/libraries/utilities/game/cards';
import { outcomeOf } from '@/libraries/utilities/game/two-player';
import layout from '@/styles/layout.module.scss';

import {
  countRemaining,
  createGame,
  type Guess,
  type GuessRecord,
  type HigherLowerState,
  isSoloWin,
  LOCAL_GUESSES_PER_PLAYER,
  makeGuess,
  SOLO_LIVES,
  SOLO_MAX_GUESSES,
  SOLO_WIN_STREAK,
  winnerOf,
} from './higher-or-lower.logic';
import styles from './higher-or-lower.module.scss';

const CARD_NAMES: Record<number, string> = { 11: 'jack', 12: 'queen', 13: 'king', 14: 'ace' };

function HigherOrLower({ mode, onFinish, players }: GameProps) {
  const { t } = useT();
  const playMode = mode === 'local' ? 'local' : 'solo';
  const isLocal = playMode === 'local';
  const [game, setGame] = useState<HigherLowerState>(() => createGame(playMode));
  const { best, submit } = useBestScore(isLocal ? undefined : 'higher-or-lower-streak');
  const names = useSideNames({ isAgainstCpu: false, players });

  const describeCard = useCallback(
    (card: HigherLowerState['current']) =>
      t('play.higherOrLower.cardName', {
        rank: CARD_NAMES[card.rank] ?? String(card.rank),
        suit: t(SUIT_KEYS[card.suit]),
      }),
    [t]
  );

  const guess = (direction: Guess) => {
    const next = makeGuess(game, direction);
    setGame(next);
    if (!isLocal) submit(next.bestStreaks[1]);
  };

  const result = useMemo<GameResult | null>(() => {
    if (game.phase !== 'finished') return null;

    if (isLocal) {
      return {
        headline: t('play.higherOrLower.localHeadline', {
          first: game.correctCounts[1],
          second: game.correctCounts[2],
        }),
        outcome: outcomeOf(winnerOf(game)),
      };
    }

    return {
      headline: t('play.higherOrLower.soloHeadline', { streak: game.bestStreaks[1] }),
      outcome: isSoloWin(game) ? 'win' : 'lose',
      summary: t('play.higherOrLower.soloSummary', {
        correct: game.correctCounts[1],
        guesses: game.guessCounts[1],
        score: game.score,
      }),
    };
  }, [game, isLocal, t]);

  useMatchResult(result, onFinish);

  const isGuessing = game.phase === 'guessing';
  const remaining = countRemaining(game);
  const lastRecord = game.history.at(-1);

  function describeOutcome(record: GuessRecord) {
    const values = { next: describeCard(record.next), previous: describeCard(record.previous) };

    if (record.outcome === 'correct') {
      return { text: t('play.higherOrLower.correct', values), tone: 'success' as const };
    }

    if (record.outcome === 'push') {
      return { text: t('play.higherOrLower.push', values), tone: 'neutral' as const };
    }

    return { text: t('play.higherOrLower.wrong', values), tone: 'danger' as const };
  }

  function outcomeLabel(outcome: GuessRecord['outcome']): string {
    const labels: Record<GuessRecord['outcome'], string> = {
      correct: t('play.higherOrLower.outcomeCorrect'),
      push: t('play.higherOrLower.outcomePush'),
      wrong: t('play.higherOrLower.outcomeWrong'),
    };

    return labels[outcome];
  }

  const status = (() => {
    if (!lastRecord) {
      return {
        text: isLocal
          ? t('play.higherOrLower.turn', { name: names[game.player] })
          : t('play.higherOrLower.prompt'),
        tone: isLocal && game.player === 2 ? ('cpu' as const) : ('you' as const),
      };
    }

    const outcomeText = describeOutcome(lastRecord);
    if (game.phase === 'finished') return { text: outcomeText.text, tone: outcomeText.tone };

    return {
      text: isLocal
        ? `${outcomeText.text} ${t('play.higherOrLower.turn', { name: names[game.player] })}`
        : outcomeText.text,
      tone: outcomeText.tone,
    };
  })();

  const scoreBoard = isLocal ? (
    <ScoreBoard
      cpu={{
        active: isGuessing && game.player === 2,
        label: names[2],
        score: game.correctCounts[2],
      }}
      middle={t('play.higherOrLower.guessProgress', {
        made: Math.max(game.guessCounts[1], game.guessCounts[2]),
        total: LOCAL_GUESSES_PER_PLAYER,
      })}
      you={{
        active: isGuessing && game.player === 1,
        label: names[1],
        score: game.correctCounts[1],
      }}
    />
  ) : (
    <ScoreBoard
      cpu={{
        label: t('play.higherOrLower.streakLabel'),
        neutral: true,
        score: game.streaks[1],
      }}
      middle={t('play.higherOrLower.lives', { lives: Math.max(game.lives, 0), total: SOLO_LIVES })}
      you={{ label: t('play.higherOrLower.scoreLabel'), score: game.score }}
    />
  );

  return (
    <div className={layout.stack}>
      {scoreBoard}

      <div className={styles.table}>
        <div className={styles.cardSlot}>
          <PlayingCard
            card={game.current}
            label={t('play.higherOrLower.currentCard', { card: describeCard(game.current) })}
            size="lg"
          />
        </div>

        <div aria-hidden="true" className={styles.value}>
          {rankLabel(game.current.rank)}
        </div>
      </div>

      <p className={layout.hint}>
        {t('play.higherOrLower.odds', {
          higher: remaining.higher,
          lower: remaining.lower,
          same: remaining.equal,
        })}
      </p>

      <div className={styles.actions}>
        <Button
          disabled={!isGuessing}
          icon="up"
          onClick={() => guess('higher')}
          size="lg"
          variant="accent"
        >
          {t('play.higherOrLower.higher')}
        </Button>

        <Button
          disabled={!isGuessing}
          icon="down"
          onClick={() => guess('lower')}
          size="lg"
          variant="secondary"
        >
          {t('play.higherOrLower.lower')}
        </Button>
      </div>

      <StatusLine tone={status.tone}>{status.text}</StatusLine>

      {game.history.length > 0 && (
        <ol aria-label={t('play.higherOrLower.historyLabel')} className={styles.history}>
          {game.history.map((record, index) => (
            <li className={styles.historyItem} data-outcome={record.outcome} key={index}>
              <span className={styles.historyNumber}>{index + 1}</span>

              <span>
                {t('play.higherOrLower.historyItem', {
                  guess:
                    record.guess === 'higher'
                      ? t('play.higherOrLower.higher')
                      : t('play.higherOrLower.lower'),
                  next: describeCard(record.next),
                  outcome: outcomeLabel(record.outcome),
                })}
              </span>
            </li>
          ))}
        </ol>
      )}

      {!isLocal && (
        <p className={layout.hint}>
          {t('play.higherOrLower.soloGoal', {
            goal: SOLO_WIN_STREAK,
            made: game.guessCounts[1],
            total: SOLO_MAX_GUESSES,
          })}
        </p>
      )}

      {!isLocal && best > 0 && (
        <p className={layout.hint}>{t('play.higherOrLower.bestEver', { streak: best })}</p>
      )}
    </div>
  );
}

const SUIT_KEYS = {
  clubs: 'play.higherOrLower.suitClubs',
  diamonds: 'play.higherOrLower.suitDiamonds',
  hearts: 'play.higherOrLower.suitHearts',
  spades: 'play.higherOrLower.suitSpades',
} as const;

HigherOrLower.displayName = 'HigherOrLower';

export default HigherOrLower;
