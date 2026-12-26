'use client';

import classNames from 'classnames';
import { useEffect, useState } from 'react';

import Heading from '@/components/atoms/heading/heading';
import Text from '@/components/atoms/text/text';
import Button from '@/components/molecules/button/button';
import { BASE_PATH } from '@/libraries/constants/site-address';
import { useT } from '@/libraries/contexts/i18n-context';
import { useBrowserValue, useIsInBrowser } from '@/libraries/hooks/browser/use-browser-value';
import { usePlayerNames } from '@/libraries/hooks/progress/use-player-names';
import { readStoredText } from '@/libraries/utilities/browser/stored-text';
import {
  createMatchId,
  joinLinkMatch,
  keepLinkMatch,
  LINK_MATCHES_KEY,
  linkMatchPath,
  type OwnLinkMatch,
  parseLinkMatches,
  readLinkMatch,
} from '@/libraries/utilities/online/link-match';

import TurnInvitation from './components/turn-invitation';
import TurnMatch from './components/turn-match';
import TurnsStart from './components/turns-start';
import styles from './turns-template.module.scss';

const readSearch = () => window.location.search;

/** Reads the address: a match, a broken link, or the page to start one. */
function Turns({ onLeave }: { onLeave: () => void }) {
  const { t } = useT();
  const { names } = usePlayerNames();
  const search = useBrowserValue(readSearch, '');

  const [opened, setOpened] = useState<null | OwnLinkMatch>(() => {
    const read = readLinkMatch(search);

    return read && joinLinkMatch(read, parseLinkMatches(readStoredText(LINK_MATCHES_KEY)));
  });

  const [isPlaying, setIsPlaying] = useState(
    () =>
      opened !== null &&
      parseLinkMatches(readStoredText(LINK_MATCHES_KEY)).some(({ id }) => id === opened.id)
  );

  const play = (match: OwnLinkMatch) => {
    const ownName = names[0]?.trim() ?? '';

    const named: OwnLinkMatch = {
      ...match,
      names: match.seat === 1 ? [ownName, match.names[1]] : [match.names[0], ownName],
    };

    keepLinkMatch(named);
    setOpened(named);
    setIsPlaying(true);
    // The address leads back to this match after a refresh, and the way back to the list.
    window.history.pushState(null, '', `${BASE_PATH}/${linkMatchPath(named, named.seat)}`);
    window.scrollTo({ top: 0 });
  };

  if (opened) {
    return isPlaying ? (
      <TurnMatch onLeave={onLeave} opened={opened} />
    ) : (
      <TurnInvitation onAccept={() => play(opened)} opened={opened} />
    );
  }

  if (new URLSearchParams(search).has('game')) {
    return (
      <div className={styles.invitation}>
        <Heading as="h1" size="xl">
          {t('turns.brokenTitle')}
        </Heading>

        <Text tone="muted">{t('turns.brokenBody')}</Text>

        <Button icon="back" onClick={onLeave}>
          {t('turns.title')}
        </Button>
      </div>
    );
  }

  return (
    <TurnsStart
      onStart={(slug) =>
        play({
          hasTurn: true,
          id: createMatchId(),
          isOver: false,
          moves: [],
          names: ['', ''],
          seat: 1,
          slug,
        })
      }
    />
  );
}

/** A match in which both people play when they have time: the moves go back and forth in a link. */
function TurnsTemplate() {
  const { t } = useT();
  const isInBrowser = useIsInBrowser();
  // The list and every match are one page with another address, so each address starts it anew.
  const [visit, setVisit] = useState(0);

  useEffect(() => {
    const startAnew = () => setVisit((current) => current + 1);
    window.addEventListener('popstate', startAnew);

    return () => window.removeEventListener('popstate', startAnew);
  }, []);

  const openList = () => {
    window.history.pushState(null, '', `${BASE_PATH}/turns/`);
    setVisit((current) => current + 1);
    window.scrollTo({ top: 0 });
  };

  if (isInBrowser) return <Turns key={visit} onLeave={openList} />;

  return (
    <div className={classNames(styles.root, styles.space)}>
      <header className={styles.intro}>
        <Heading as="h1" size="xl">
          {t('turns.title')}
        </Heading>

        <Text tone="muted">{t('turns.lead')}</Text>
      </header>
    </div>
  );
}

TurnsTemplate.displayName = 'TurnsTemplate';

export default TurnsTemplate;
