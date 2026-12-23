'use client';

import { useT } from '@/libraries/contexts/i18n-context';

import { accuracyOf, type SpotItState } from '../spot-it.logic';
import styles from '../spot-it.module.scss';

export interface SpotItScoresProps {
  game: SpotItState;
  playerName: (index: number) => string;
}

/** One box for each player, with the player whose turn it is marked. */
function SpotItScores({ game, playerName }: SpotItScoresProps) {
  const { t } = useT();
  const isOver = game.phase === 'finished';

  return (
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
  );
}

SpotItScores.displayName = 'SpotItScores';

export default SpotItScores;
