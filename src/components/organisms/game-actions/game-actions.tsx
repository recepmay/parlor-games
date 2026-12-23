'use client';

import type { GameSlug } from '@/libraries/constants/games';

import IconButton from '@/components/atoms/icon-button/icon-button';
import { useT } from '@/libraries/contexts/i18n-context';
import { useStoredText } from '@/libraries/hooks/use-stored-text';
import {
  FAVOURITES_KEY,
  parseFavourites,
  toggleFavourite,
} from '@/libraries/utilities/favourite-games';
import { SOUND_KEY, switchSound } from '@/libraries/utilities/sounds';

import styles from './game-actions.module.scss';

export interface GameActionsProps {
  slug: GameSlug;
}

/** Two small switches at the top of a game: whether it is a favourite, and the sounds of all games. */
function GameActions({ slug }: GameActionsProps) {
  const { t } = useT();
  const favourites = parseFavourites(useStoredText(FAVOURITES_KEY));
  const isFavourite = favourites.some((game) => game.slug === slug);
  const isSoundOn = useStoredText(SOUND_KEY) === 'on';

  return (
    <div className={styles.root}>
      <IconButton
        icon="favourite"
        isFilled={isFavourite}
        isPressed={isFavourite}
        label={t('game.favourite')}
        onPress={() => toggleFavourite(slug)}
      />
      <IconButton
        icon={isSoundOn ? 'sound-on' : 'sound-off'}
        isPressed={isSoundOn}
        label={t('game.sound')}
        onPress={() => switchSound(!isSoundOn)}
      />
    </div>
  );
}

GameActions.displayName = 'GameActions';

export default GameActions;
