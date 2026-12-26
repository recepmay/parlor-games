'use client';

import { useEffect, useRef, useState } from 'react';

import type { GameSlug } from '@/libraries/constants/games';
import type { GameResult, Level } from '@/types/game';
import type { Roster, ScoreRanking } from '@/types/players';

import Heading from '@/components/atoms/heading/heading';
import Text from '@/components/atoms/text/text';
import { describeMatch } from '@/components/organisms/relay-match/relay-match';
import GameLoader from '@/components/utilities/game-loader/game-loader';
import { useT } from '@/libraries/contexts/i18n-context';

import styles from './online-relay.module.scss';

export interface OnlineRelayProps {
  /** The seats that are still connected. A seat that left is not waited for. */
  connectedSeatIds: ReadonlySet<string>;
  difficulty: Level;
  localSeatId: string;
  onFinish: (result: GameResult) => void;
  ranking: ScoreRanking;
  /** Tells the other seats this device's final score. */
  reportScore: (score: number) => void;
  roster: Roster;
  /** The final scores that have come in so far, by seat, including this device's own. */
  scores: Readonly<Record<string, number>>;
  /** The number everybody's run is made from, so that all runs are alike. */
  seed: number;
  slug: GameSlug;
}

/**
 * A score game played online: everybody plays their own run at the same time, and when the last
 * score is in, everybody ranks the same scores the same way. The game never knows it is online.
 */
function OnlineRelay({
  connectedSeatIds,
  difficulty,
  localSeatId,
  onFinish,
  ranking,
  reportScore,
  roster,
  scores,
  seed,
  slug,
}: OnlineRelayProps) {
  const { t } = useT();
  const [hasFinishedRun, setHasFinishedRun] = useState(false);
  // After a refresh the run is only gone if its score was already told to the others.
  const hasPlayed = hasFinishedRun || scores[localSeatId] !== undefined;
  const hasReported = useRef(false);
  const localSeat = roster.find((seat) => seat.id === localSeatId);

  const waitingFor = roster.filter(
    (seat) => connectedSeatIds.has(seat.id) && scores[seat.id] === undefined
  );

  const isEveryoneDone = hasPlayed && waitingFor.length === 0;

  useEffect(() => {
    if (!isEveryoneDone || hasReported.current) return;
    hasReported.current = true;
    const scored = roster.filter((seat) => scores[seat.id] !== undefined);
    const scoreList = scored.map((seat) => ({ score: scores[seat.id] ?? 0, seatId: seat.id }));
    onFinish(describeMatch(scored, scoreList, ranking, t, localSeatId));
  }, [isEveryoneDone, localSeatId, onFinish, ranking, roster, scores, t]);

  if (!localSeat) return null;

  if (hasPlayed) {
    return (
      <div className={styles.waiting}>
        <Heading as="h3" size="md">
          {t('room.yourScore', { score: scores[localSeatId] ?? 0 })}
        </Heading>

        <div role="status">
          <Text tone="muted">
            {waitingFor.length > 0
              ? t('room.waitingForScores', {
                  names: waitingFor.map((seat) => seat.name).join(', '),
                })
              : t('room.allFinished')}
          </Text>
        </div>
      </div>
    );
  }

  return (
    <GameLoader
      difficulty={difficulty}
      mode="solo"
      onFinish={(result) => {
        reportScore(result.score ?? 0);
        setHasFinishedRun(true);
      }}
      players={[localSeat]}
      seed={seed}
      slug={slug}
    />
  );
}

OnlineRelay.displayName = 'OnlineRelay';

export default OnlineRelay;
