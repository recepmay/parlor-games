'use client';

import { useRef, useState } from 'react';

import type { GameSlug } from '@/libraries/constants/games';
import type { GameResult, Level } from '@/types/game';
import type { Roster, ScoreRanking } from '@/types/players';

import PassScreen from '@/components/molecules/pass-screen/pass-screen';
import GameLoader from '@/components/utilities/game-loader/game-loader';
import { useT } from '@/libraries/contexts/i18n-context';
import { rankScores, type SeatScore, winnersOf } from '@/libraries/utilities/game/standings';

import styles from './relay-match.module.scss';

export interface RelayMatchProps {
  difficulty: Level;
  onFinish: (result: GameResult) => void;
  /** Whether a higher or a lower score wins. */
  ranking: ScoreRanking;
  /** The people who take turns, in seating order. */
  roster: Roster;
  slug: GameSlug;
}

/**
 * Pass and play for any game that is played for a score. Each person plays their own run of the
 * game, alone, one after the other. Then everyone is ranked by score.
 *
 * Nothing in here is specific to one device. In a room, each person would run their own copy at
 * the same time, send the final score as a `score` message, and this component's ranking step
 * would be reused unchanged.
 */
function RelayMatch({ difficulty, onFinish, ranking, roster, slug }: RelayMatchProps) {
  const { t } = useT();
  const [turn, setTurn] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [scores, setScores] = useState<readonly SeatScore[]>([]);
  // A game reports its result once, but a render in between must not count it twice.
  const reportedTurn = useRef(-1);

  const seat = roster[turn];
  if (!seat) return null;
  const previous = scores.at(-1);
  const previousSeat = roster.find((candidate) => candidate.id === previous?.seatId);

  const handleTurnFinished = (result: GameResult) => {
    if (reportedTurn.current === turn) return;
    reportedTurn.current = turn;
    const nextScores = [...scores, { score: result.score ?? 0, seatId: seat.id }];
    setScores(nextScores);

    if (turn < roster.length - 1) {
      setTurn(turn + 1);
      setIsPlaying(false);

      return;
    }

    onFinish(describeMatch(roster, nextScores, ranking, t));
  };

  if (!isPlaying) {
    return (
      <PassScreen
        buttonLabel={t('relay.ready', { name: seat.name })}
        description={
          previous && previousSeat
            ? t('relay.passDescriptionAfter', {
                name: seat.name,
                previous: previousSeat.name,
                score: previous.score,
              })
            : t('relay.passDescription', { name: seat.name })
        }
        onReady={() => setIsPlaying(true)}
        title={t('relay.passTitle', { name: seat.name })}
        tone={seat.tone}
      />
    );
  }

  return (
    <div className={styles.root}>
      <p className={styles.turn} data-tone={seat.tone}>
        <span className={styles.name}>{seat.name}</span>

        <span className={styles.position}>
          {t('relay.turn', { position: turn + 1, total: roster.length })}
        </span>
      </p>

      <GameLoader
        difficulty={difficulty}
        key={seat.id}
        mode="solo"
        onFinish={handleTurnFinished}
        players={[seat]}
        slug={slug}
      />
    </div>
  );
}

RelayMatch.displayName = 'RelayMatch';

/** The match result: who won, the ranking, and an outcome the template can colour its banner by. */
export function describeMatch(
  roster: Roster,
  scores: readonly SeatScore[],
  ranking: ScoreRanking,
  t: (key: 'relay.tie' | 'relay.winner', values: Record<string, number | string>) => string,
  /** Whose point of view the outcome is from. Leave out for a match on one device. */
  viewerSeatId?: string
): GameResult {
  const standings = rankScores(roster, scores, ranking);
  const winners = winnersOf(standings);
  const isTie = winners.length > 1;
  const winner = winners[0];
  // The banner is from one person's point of view. On one device that is the first seat when two
  // play, and a plain win when more play. Online it is always the person looking at the screen.
  const viewerIsWinner = winners.some((entry) => entry.seatId === viewerSeatId);

  const outcome = viewerSeatId
    ? viewerIsWinner
      ? isTie
        ? 'draw'
        : 'win'
      : 'lose'
    : isTie
      ? 'draw'
      : roster.length === 2 && winner?.seatId !== 'seat-1'
        ? 'lose'
        : 'win';

  return {
    headline: isTie
      ? t('relay.tie', { names: winners.map((entry) => entry.name).join(', ') })
      : t('relay.winner', { name: winner?.name ?? '' }),
    outcome,
    score: winner?.score,
    standings,
  };
}

export default RelayMatch;
