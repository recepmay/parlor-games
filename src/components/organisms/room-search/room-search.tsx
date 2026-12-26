'use client';

import { useEffect, useState } from 'react';

import Heading from '@/components/atoms/heading/heading';
import Text from '@/components/atoms/text/text';
import Button from '@/components/molecules/button/button';
import { useT } from '@/libraries/contexts/i18n-context';
import { initialOf } from '@/libraries/utilities/text/text';

import styles from './room-search.module.scss';

/** After this long without an opponent, the person is told it may take a while. */
const SLOW_SEARCH_MILLISECONDS = 20_000;

export interface RoomSearchProps {
  /** The game being looked for, or the words for "any game". Already translated. */
  gameLabel: string;
  onCancel: () => void;
  /** Stops looking and opens a room for friends instead. Offered when the search is slow. */
  onCreateRoom: () => void;
  playerName: string;
}

/** Looking for an opponent: who you are, the empty place across from you, and a way out. */
function RoomSearch({ gameLabel, onCancel, onCreateRoom, playerName }: RoomSearchProps) {
  const { t } = useT();
  const [isSlow, setIsSlow] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setIsSlow(true), SLOW_SEARCH_MILLISECONDS);

    return () => clearTimeout(timer);
  }, []);

  return (
    <div className={styles.root}>
      <div aria-hidden="true" className={styles.versus}>
        <span className={styles.you}>{initialOf(playerName)}</span>

        <span className={styles.trail}>
          <i />

          <i />

          <i />
        </span>

        <span className={styles.opponent}>?</span>
      </div>

      <div className={styles.copy}>
        <Heading as="h1" size="xl">
          {t('room.searchingTitle')}
        </Heading>

        <Text tone="muted">{t('room.searchingFor', { game: gameLabel, name: playerName })}</Text>
      </div>

      <div className={styles.hint} role="status">
        <Text tone="muted">{isSlow ? t('room.searchingLong') : t('room.searching')}</Text>
      </div>

      <div className={styles.actions}>
        {isSlow && (
          <Button onClick={onCreateRoom} variant="primary">
            {t('room.create')}
          </Button>
        )}

        <Button onClick={onCancel} variant="secondary">
          {t('room.cancel')}
        </Button>
      </div>
    </div>
  );
}

RoomSearch.displayName = 'RoomSearch';

export default RoomSearch;
