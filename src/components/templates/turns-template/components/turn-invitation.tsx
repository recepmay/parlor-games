'use client';

import Heading from '@/components/atoms/heading/heading';
import TextField from '@/components/atoms/text-field/text-field';
import Text from '@/components/atoms/text/text';
import Button from '@/components/molecules/button/button';
import { useT } from '@/libraries/contexts/i18n-context';
import { usePlayerNames } from '@/libraries/hooks/progress/use-player-names';
import { type OwnLinkMatch } from '@/libraries/utilities/online/link-match';
import { MAX_NAME_LENGTH } from '@/libraries/utilities/online/room-protocol';

import styles from '../turns-template.module.scss';

/** Asks somebody who opens a link for the first time what they are called, and then lets them play. */
function TurnInvitation({ onAccept, opened }: { onAccept: () => void; opened: OwnLinkMatch }) {
  const { t } = useT();
  const { names, setName } = usePlayerNames();
  const sender = opened.names[opened.seat === 1 ? 1 : 0] || t('turns.someone');

  return (
    <div className={styles.invitation}>
      <Heading as="h1" size="xl">
        {t('turns.invitedTitle', { game: t(`games.${opened.slug}.title`), name: sender })}
      </Heading>

      <Text tone="muted">{t('turns.lead')}</Text>

      <TextField
        autoComplete="nickname"
        label={t('room.nameLabel')}
        maxLength={MAX_NAME_LENGTH}
        onChange={(name) => setName(0, name)}
        value={names[0] ?? ''}
      />

      <Button fullWidth onClick={onAccept} size="lg" variant="start">
        {t('turns.accept')}
      </Button>
    </div>
  );
}

TurnInvitation.displayName = 'TurnInvitation';

export default TurnInvitation;
