'use client';

import type { GameSlug } from '@/libraries/constants/games';
import type { RoomState } from '@/libraries/hooks/online/use-room-session';
import type { GameResult, Level, OnlineMatch } from '@/types/game';
import type { ScoreRanking } from '@/types/players';

import Text from '@/components/atoms/text/text';
import OnlineRelay from '@/components/organisms/online-relay/online-relay';
import GameLoader from '@/components/utilities/game-loader/game-loader';
import { getGame } from '@/libraries/constants/games';
import { useT } from '@/libraries/contexts/i18n-context';
import { canBeWatched } from '@/libraries/utilities/online/online-games';

import styles from './online-stage.module.scss';

export interface OnlineStageProps {
  difficulty: Level;
  onFinish: (result: GameResult) => void;
  /** The line to the other seats, once a match has started. */
  online: null | OnlineMatch;
  /** Set for a game played for a score, which everybody plays at once. Turn games leave it out. */
  ranking?: ScoreRanking;
  reportScore: (score: number) => void;
  slug: GameSlug;
  state: RoomState;
}

/**
 * The game area of an online room. Until a match starts it says what is going on; then it shows the
 * game, played the way that game is played online: all at once for score games, move by move for
 * turn games.
 */
function OnlineStage({
  difficulty,
  onFinish,
  online,
  ranking,
  reportScore,
  slug,
  state,
}: OnlineStageProps) {
  const { t } = useT();

  if (state.phase !== 'ready' || !state.match || !online) {
    const message =
      state.phase === 'ready'
        ? t('room.stageLobby')
        : state.phase === 'connecting'
          ? t('room.connecting')
          : t('room.stageIdle');

    return (
      <div className={styles.message}>
        <Text align="center" tone="muted">
          {message}
        </Text>
      </div>
    );
  }

  const { match, room } = state;

  const awayNames = room.seats
    .filter((seat) => seat.isAway && !seat.isWatching)
    .map((seat) => seat.name);

  const game = getGame(slug);
  const canWatch = game !== undefined && canBeWatched(game);

  const notice = state.isReconnecting
    ? t('room.reconnecting')
    : awayNames.length > 0
      ? t('room.waitingForReturn', { names: awayNames.join(', ') })
      : state.isWatching && canWatch
        ? t('room.watching')
        : null;

  // Always there, so that a screen reader hears it when it fills.
  const connectionNotice = (
    <div className={styles.connection} role="status">
      {notice}
    </div>
  );

  if (state.isWatching && !canWatch) {
    return (
      <div className={styles.message}>
        <Text align="center" tone="muted">
          {t('room.waitingForNextMatch')}
        </Text>
      </div>
    );
  }

  if (ranking) {
    return (
      <>
        {connectionNotice}

        <OnlineRelay
          connectedSeatIds={
            new Set(room.seats.filter((seat) => seat.isConnected).map((seat) => seat.id))
          }
          difficulty={difficulty}
          localSeatId={state.localSeatId}
          onFinish={onFinish}
          ranking={ranking}
          reportScore={reportScore}
          roster={match.roster}
          scores={state.scores}
          seed={match.seed}
          slug={slug}
        />
      </>
    );
  }

  return (
    <>
      {connectionNotice}

      <GameLoader
        difficulty={difficulty}
        // Played back from its start after a lost connection, a turn game begins anew.
        key={match.playback}
        mode="online"
        onFinish={onFinish}
        online={online}
        players={match.roster}
        slug={slug}
      />
    </>
  );
}

OnlineStage.displayName = 'OnlineStage';

export default OnlineStage;
