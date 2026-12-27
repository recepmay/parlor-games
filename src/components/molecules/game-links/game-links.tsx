import Link from 'next/link';

import type { GameMeta } from '@/libraries/constants/games';

import Icon from '@/components/atoms/icon/icon';
import { useT } from '@/libraries/contexts/i18n-context';

import styles from './game-links.module.scss';

export interface GameLinksProps {
  games: readonly Pick<GameMeta, 'category' | 'icon' | 'slug'>[];
  onLeave?: () => void;
}

/** A short list of games, one on each line. */
function GameLinks({ games, onLeave }: GameLinksProps) {
  const { t } = useT();

  return (
    <ul className={styles.root}>
      {games.map((game) => (
        <li key={game.slug}>
          <Link className={styles.link} href={`/games/${game.slug}`} onClick={onLeave}>
            <Icon name={game.icon} size={20} />

            <span className={styles.title}>{t(`games.${game.slug}.title`)}</span>

            <span className={styles.category}>{t(`categories.${game.category}`)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

GameLinks.displayName = 'GameLinks';

export default GameLinks;
