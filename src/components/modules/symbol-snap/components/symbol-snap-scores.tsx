'use client';

import { useT } from '@/libraries/contexts/i18n-context';

import { accuracyOf, type SymbolSnapState } from '../symbol-snap.logic';
import styles from '../symbol-snap.module.scss';

export interface SymbolSnapScoresProps {
  game: SymbolSnapState;
  playerName: (index: number) => string;
}

/** One box for each player, with the player whose turn it is marked. */
function SymbolSnapScores({ game, playerName }: SymbolSnapScoresProps) {
  const { t } = useT();
  const isOver = game.phase === 'finished';

  return (
    <ul aria-label={t('play.symbolSnap.scoreLabel')} className={styles.scores}>
      {game.players.map((player, index) => (
        <li
          aria-current={game.current === index && !isOver ? 'true' : undefined}
          className={`${styles.score} ${game.current === index && !isOver ? styles.activeScore : ''}`}
          key={index}
        >
          <span className={styles.scoreName}>{playerName(index)}</span>

          <span className={styles.scoreValue}>
            {game.mode === 'classic'
              ? t('play.symbolSnap.pointsValue', { points: player.score })
              : t('play.symbolSnap.cardsValue', { cards: player.stack.length })}
          </span>

          {game.mode === 'classic' ? (
            <span className={styles.scoreDetail}>
              {t('play.symbolSnap.streakValue', {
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

SymbolSnapScores.displayName = 'SymbolSnapScores';

export default SymbolSnapScores;
