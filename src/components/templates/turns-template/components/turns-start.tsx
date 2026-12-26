'use client';

import Heading from '@/components/atoms/heading/heading';
import Icon from '@/components/atoms/icon/icon';
import TextField from '@/components/atoms/text-field/text-field';
import Text from '@/components/atoms/text/text';
import { getGame } from '@/libraries/constants/games';
import { useT } from '@/libraries/contexts/i18n-context';
import { usePlayerNames } from '@/libraries/hooks/progress/use-player-names';
import { LINK_GAME_SLUGS, type LinkGameSlug } from '@/libraries/utilities/online/link-match';
import { MAX_NAME_LENGTH } from '@/libraries/utilities/online/room-protocol';

import styles from '../turns-template.module.scss';
import OwnMatches from './own-matches';

/** Where a match by link starts, and where the ones under way can be found again. */
function TurnsStart({ onStart }: { onStart: (slug: LinkGameSlug) => void }) {
  const { t } = useT();
  const { names, setName } = usePlayerNames();

  return (
    <div className={styles.root}>
      <header className={styles.intro}>
        <Heading as="h1" size="xl">
          {t('turns.title')}
        </Heading>

        <Text tone="muted">{t('turns.lead')}</Text>
      </header>

      <OwnMatches />

      <section aria-labelledby="new-heading" className={styles.section}>
        <Heading as="h2" id="new-heading" size="lg">
          {t('turns.newTitle')}
        </Heading>

        <div className={styles.name}>
          <TextField
            autoComplete="nickname"
            label={t('room.nameLabel')}
            maxLength={MAX_NAME_LENGTH}
            onChange={(name) => setName(0, name)}
            placeholder={t('room.namePlaceholder')}
            value={names[0] ?? ''}
          />
        </div>

        <p className={styles.pick} id="games-heading">
          {t('turns.pick')}
        </p>

        <ul aria-labelledby="games-heading" className={styles.games}>
          {LINK_GAME_SLUGS.map((slug) => (
            <li key={slug}>
              <button className={styles.game} onClick={() => onStart(slug)} type="button">
                <Icon name={getGame(slug)?.icon ?? 'play'} size={22} />

                {t(`games.${slug}.title`)}
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

TurnsStart.displayName = 'TurnsStart';

export default TurnsStart;
