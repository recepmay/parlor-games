import classNames from 'classnames';

import type { RankedPlayer } from '@/libraries/utilities/progress/scorecard';

import Avatar from '@/components/atoms/avatar/avatar';
import IconButton from '@/components/atoms/icon-button/icon-button';
import { useT } from '@/libraries/contexts/i18n-context';
import { useStoredText } from '@/libraries/hooks/browser/use-stored-text';
import { findPicture, PICTURE_KEY } from '@/libraries/utilities/progress/profile';

import styles from '../scoreboard-template.module.scss';

export interface LeaderboardProps {
  onRemove: (friendId: string) => void;
  players: readonly RankedPlayer[];
}

/** The date is a calendar day, so it must not move with the time zone. */
const shortDate = new Intl.DateTimeFormat('en', {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
});

/** You and your friends, best first. */
function Leaderboard({ onRemove, players }: LeaderboardProps) {
  const { t } = useT();
  const ownPicture = findPicture(useStoredText(PICTURE_KEY));

  return (
    <ol aria-labelledby="ranking-heading" className={styles.ranking}>
      {players.map(({ friend, points, rank }) => {
        const name = friend ? friend.name || t('scoreboard.someone') : t('common.you');

        return (
          <li
            className={classNames(
              styles.player,
              !friend && styles.you,
              rank === 1 && points > 0 && styles.leading
            )}
            key={friend?.id ?? 'you'}
          >
            <span className={styles.rank}>{rank}</span>

            <Avatar name={name} picture={friend ? friend.picture : ownPicture} />

            <span className={styles.playerName}>
              <span>{name}</span>

              {friend && (
                <span className={styles.date}>
                  {t('scoreboard.updated', { date: shortDate.format(new Date(friend.dayKey)) })}
                </span>
              )}
            </span>

            <span className={styles.playerPoints}>{points}</span>

            {friend && (
              <IconButton
                icon="close"
                label={t('scoreboard.remove', { name })}
                onPress={() => onRemove(friend.id)}
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}

Leaderboard.displayName = 'Leaderboard';

export default Leaderboard;
