import classNames from 'classnames';
import Link from 'next/link';
import { useId } from 'react';

import type { GameMeta } from '@/libraries/constants/games';

import Icon from '@/components/atoms/icon/icon';
import StarRow from '@/components/atoms/star-row/star-row';

import styles from './game-tile.module.scss';

export interface GameTileProps {
  /** Optional alternate name (e.g. a localized original), shown smaller under the title. */
  aka?: string;
  categoryLabel: string;
  /** One short sentence about the game, shown in a tooltip when the icon is hovered. */
  description: string;
  game: GameMeta;
  modeLabels: string[];
  /** What was reached in the game. Left out as long as there are none. */
  stars?: { count: number; label: string };
  title: string;
}

/** A catalog tile. Its silhouette comes from `game.shape`, its colour from the category. */
function GameTile({
  aka,
  categoryLabel,
  description,
  game,
  modeLabels,
  stars,
  title,
}: GameTileProps) {
  const descriptionId = useId();

  return (
    <Link
      aria-describedby={descriptionId}
      className={classNames(styles.root, styles[game.shape], styles[game.category])}
      href={`/games/${game.slug}`}
    >
      <span className={styles.surface}>
        <span className={styles.glyph}>
          <Icon name={game.icon} size={96} strokeWidth={1.5} />
        </span>
      </span>

      <span className={styles.body}>
        <span className={styles.category}>{categoryLabel}</span>

        <span className={styles.title}>{title}</span>

        {aka && <span className={styles.aka}>{aka}</span>}
      </span>

      <span className={styles.meta}>
        <span className={styles.modes}>
          {modeLabels.map((label, position) => (
            <span key={label}>
              {position < modeLabels.length - 1 ? [label, ' ·'].join('') : label}
            </span>
          ))}
        </span>

        {stars && <StarRow count={stars.count} label={stars.label} size={18} />}
      </span>

      <span aria-hidden="true" className={styles.tooltip} id={descriptionId}>
        <Icon name={game.icon} size={22} strokeWidth={1.75} />

        <span>{description}</span>
      </span>
    </Link>
  );
}

GameTile.displayName = 'GameTile';

export default GameTile;
