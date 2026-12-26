'use client';

import type { PointsByCategory } from '@/libraries/utilities/progress/points';

import TextField from '@/components/atoms/text-field/text-field';
import Text from '@/components/atoms/text/text';
import Button from '@/components/molecules/button/button';
import { addressOf } from '@/libraries/constants/site-address';
import { useT } from '@/libraries/contexts/i18n-context';
import { useShareText } from '@/libraries/hooks/browser/use-share-text';
import { useStoredText } from '@/libraries/hooks/browser/use-stored-text';
import { readPlayerId } from '@/libraries/hooks/progress/use-friends';
import {
  PLAYER_NAME_MAX_LENGTH,
  usePlayerNames,
} from '@/libraries/hooks/progress/use-player-names';
import { totalOf } from '@/libraries/utilities/progress/points';
import { findPicture, PICTURE_KEY } from '@/libraries/utilities/progress/profile';
import { scorecardHref } from '@/libraries/utilities/progress/scorecard';

import styles from '../scoreboard-template.module.scss';

export interface CompareFormProps {
  points: PointsByCategory;
}

/** Sends the own points to a friend, as a link. */
function CompareForm({ points }: CompareFormProps) {
  const { t } = useT();
  const { names, setName } = usePlayerNames();
  const { isCopied, share } = useShareText();
  const name = names[0] ?? '';
  const picture = findPicture(useStoredText(PICTURE_KEY));

  const sendScorecard = () => {
    const href = scorecardHref({ id: readPlayerId(), name: name.trim(), picture, points });
    const text = t('scoreboard.shareText', { count: totalOf(points) });
    void share(text, addressOf(href.slice(1)));
  };

  return (
    <div className={styles.compare}>
      <Text size="sm" tone="muted">
        {t('scoreboard.compareText')}
      </Text>

      <div className={styles.compareRow}>
        <TextField
          autoComplete="nickname"
          label={t('room.nameLabel')}
          maxLength={PLAYER_NAME_MAX_LENGTH}
          onChange={(value) => setName(0, value)}
          placeholder={t('room.namePlaceholder')}
          value={name}
        />

        <Button icon={isCopied ? 'check' : 'share'} onClick={sendScorecard} variant="secondary">
          {isCopied ? t('scoreboard.linkCopied') : t('scoreboard.compareAction')}
        </Button>
      </div>
    </div>
  );
}

CompareForm.displayName = 'CompareForm';

export default CompareForm;
