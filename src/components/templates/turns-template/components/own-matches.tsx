'use client';

import Heading from '@/components/atoms/heading/heading';
import IconButton from '@/components/atoms/icon-button/icon-button';
import Icon from '@/components/atoms/icon/icon';
import { getGame } from '@/libraries/constants/games';
import { BASE_PATH } from '@/libraries/constants/site-address';
import { useT } from '@/libraries/contexts/i18n-context';
import { useStoredText } from '@/libraries/hooks/browser/use-stored-text';
import {
  forgetLinkMatch,
  LINK_MATCHES_KEY,
  linkMatchPath,
  parseLinkMatches,
} from '@/libraries/utilities/online/link-match';

import styles from '../turns-template.module.scss';

/** The matches that were started or opened on this device. */
function OwnMatches() {
  const { t } = useT();
  const matches = parseLinkMatches(useStoredText(LINK_MATCHES_KEY));
  if (matches.length === 0) return null;

  return (
    <section aria-labelledby="matches-heading" className={styles.section}>
      <Heading as="h2" id="matches-heading" size="lg">
        {t('turns.matchesTitle')}
      </Heading>

      <ul className={styles.matches}>
        {matches.map((match) => {
          const name = match.names[match.seat === 1 ? 1 : 0] || t('turns.friend');

          const state = match.isOver
            ? t('turns.over')
            : match.hasTurn
              ? t('turns.yourMove')
              : t('turns.waiting', { name });

          return (
            <li key={match.id}>
              {/* A full page load, because it is the page this list is on with another match. */}
              <a className={styles.match} href={`${BASE_PATH}/${linkMatchPath(match, match.seat)}`}>
                <Icon name={getGame(match.slug)?.icon ?? 'play'} size={22} />

                <span className={styles.matchGame}>{t(`games.${match.slug}.title`)}</span>

                <span className={!match.isOver && match.hasTurn ? styles.yourMove : styles.waiting}>
                  {state}
                </span>
              </a>

              <IconButton
                icon="close"
                label={t('turns.remove', { game: t(`games.${match.slug}.title`), name })}
                onPress={() => forgetLinkMatch(match.id)}
              />
            </li>
          );
        })}
      </ul>
    </section>
  );
}

OwnMatches.displayName = 'OwnMatches';

export default OwnMatches;
