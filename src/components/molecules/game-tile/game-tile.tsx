import classNames from 'classnames';
import Link from 'next/link';

import type { GameMeta } from '@/libraries/constants/games';

import Icon from '@/components/atoms/icon/icon';

import styles from './game-tile.module.scss';

export interface GameTileProps {
  /** Optional alternate name (e.g. a localized original), shown smaller under the title. */
  aka?: string;
  categoryLabel: string;
  game: GameMeta;
  modeLabels: string[];
  recordLabel?: string;
  title: string;
}

/** A catalog tile. Its silhouette comes from `game.shape`, its colour from the category. */
function GameTile({ aka, categoryLabel, game, modeLabels, recordLabel, title }: GameTileProps) {
  return (
    <Link
      className={classNames(styles.root, styles[game.shape], styles[game.category])}
      href={`/games/${game.slug}`}
    >
      <span className={styles.glyph}>
        <Icon name={game.icon} size={96} strokeWidth={1.5} />
      </span>
      <span className={styles.body}>
        <span className={styles.category}>{categoryLabel}</span>
        <span className={styles.title}>{title}</span>
        {aka && <span className={styles.aka}>{aka}</span>}
      </span>
      <span className={styles.meta}>
        <span>{modeLabels.join(' · ')}</span>
        {recordLabel && <span className={styles.record}>{recordLabel}</span>}
      </span>
    </Link>
  );
}

GameTile.displayName = 'GameTile';

export default GameTile;
