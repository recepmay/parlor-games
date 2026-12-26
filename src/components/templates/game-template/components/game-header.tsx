import type { GameSlug } from '@/libraries/constants/games';

import Heading from '@/components/atoms/heading/heading';
import Text from '@/components/atoms/text/text';
import { useT } from '@/libraries/contexts/i18n-context';

import styles from '../game-template.module.scss';

export interface GameHeaderProps {
  slug: GameSlug;
}

function GameHeader({ slug }: GameHeaderProps) {
  const { maybe, t } = useT();
  // Optional other name, such as a traditional one. Never the name of a product: see the instructions on names.
  const aka = maybe(`games.${slug}.aka`);

  return (
    <header className={styles.header}>
      <Heading as="h1" size="xl">
        {t(`games.${slug}.title`)}
      </Heading>

      <Text size="lg" tone="muted">
        {t(`games.${slug}.tagline`)}
      </Text>

      {aka && (
        <Text size="sm" tone="faint">
          {`${aka} · ${t('game.originalName')}`}
        </Text>
      )}
    </header>
  );
}

GameHeader.displayName = 'GameHeader';

export default GameHeader;
