'use client';

import { useState } from 'react';

import Heading from '@/components/atoms/heading/heading';
import Text from '@/components/atoms/text/text';
import Button from '@/components/molecules/button/button';
import { useT } from '@/libraries/contexts/i18n-context';
import { useBrowserValue } from '@/libraries/hooks/browser/use-browser-value';
import { useToday } from '@/libraries/hooks/browser/use-today';
import { readPlayerId } from '@/libraries/hooks/progress/use-friends';
import { totalOf } from '@/libraries/utilities/progress/points';
import { type Friend, readScorecard } from '@/libraries/utilities/progress/scorecard';

import styles from '../scoreboard-template.module.scss';

export interface FriendRequestProps {
  onAccept: (friend: Friend) => void;
}

const readSearch = () => window.location.search;

/** Shown when the page was opened with the scorecard of a friend. Nothing is added without a yes. */
function FriendRequest({ onAccept }: FriendRequestProps) {
  const { t } = useT();
  const today = useToday();
  const search = useBrowserValue(readSearch, '');
  const [isAnswered, setIsAnswered] = useState(false);
  const card = readScorecard(search);

  if (!card || isAnswered) return null;

  const name = card.name || t('scoreboard.someone');
  const isOwnCard = card.id === readPlayerId();

  const answer = (isAccepted: boolean) => {
    if (isAccepted) onAccept({ ...card, dayKey: today });
    setIsAnswered(true);
    // A refresh must not ask again.
    window.history.replaceState(null, '', window.location.pathname);
  };

  return (
    <section aria-labelledby="request-heading" className={styles.request}>
      <div className={styles.requestText}>
        <Heading as="h2" id="request-heading" size="md">
          {isOwnCard ? t('scoreboard.ownCardTitle') : t('scoreboard.requestTitle', { name })}
        </Heading>

        <Text>
          {isOwnCard
            ? t('scoreboard.ownCardText')
            : t('scoreboard.requestText', { count: totalOf(card.points) })}
        </Text>
      </div>

      <div className={styles.actions}>
        {isOwnCard ? (
          <Button onClick={() => answer(false)} variant="secondary">
            {t('scoreboard.close')}
          </Button>
        ) : (
          <>
            <Button icon="plus" onClick={() => answer(true)} variant="start">
              {t('scoreboard.accept')}
            </Button>

            <Button onClick={() => answer(false)} variant="secondary">
              {t('scoreboard.decline')}
            </Button>
          </>
        )}
      </div>
    </section>
  );
}

FriendRequest.displayName = 'FriendRequest';

export default FriendRequest;
