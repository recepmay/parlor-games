'use client';

import type { GameSlug } from '@/libraries/constants/games';

import IconButton from '@/components/atoms/icon-button/icon-button';
import { useT } from '@/libraries/contexts/i18n-context';
import { useFullscreen } from '@/libraries/hooks/browser/use-fullscreen';
import { useStoredText } from '@/libraries/hooks/browser/use-stored-text';
import { SOUND_KEY, switchSound } from '@/libraries/utilities/browser/sounds';
import {
  FAVOURITES_KEY,
  parseFavourites,
  toggleFavourite,
} from '@/libraries/utilities/progress/favourite-games';

import styles from './game-actions.module.scss';

export interface GameActionsProps {
  slug: GameSlug;
}

/** Small switches at the top of a game: whether it is a favourite, the sounds and the full screen. */
function GameActions({ slug }: GameActionsProps) {
  const { t } = useT();
  const favourites = parseFavourites(useStoredText(FAVOURITES_KEY));
  const isFavourite = favourites.some((game) => game.slug === slug);
  const fullscreen = useFullscreen();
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

      {fullscreen.isSupported && (
        <IconButton
          icon={fullscreen.isFullscreen ? 'fullscreen-off' : 'fullscreen-on'}
          isPressed={fullscreen.isFullscreen}
          label={t('game.fullscreen')}
          onPress={fullscreen.toggle}
        />
      )}
    </div>
  );
}

GameActions.displayName = 'GameActions';

export default GameActions;
