'use client';

import classNames from 'classnames';
import { useState } from 'react';

import Heading from '@/components/atoms/heading/heading';
import Icon from '@/components/atoms/icon/icon';
import ProgressBar from '@/components/atoms/progress-bar/progress-bar';
import Text from '@/components/atoms/text/text';
import Button from '@/components/molecules/button/button';
import { useT } from '@/libraries/contexts/i18n-context';
import { useStoredChanges } from '@/libraries/hooks/browser/use-stored-text';
import { readAchievements } from '@/libraries/utilities/progress/achievements';

import styles from '../scoreboard-template.module.scss';

/** Two rows on a wide screen. */
const FIRST_SHOWN = 8;

/** Goals for the long run: the ones that were reached, and then the nearest ones. */
function AchievementList() {
  const { t } = useT();

  // Read again when results arrive, from the account or from another tab.
  useStoredChanges();

  const achievements = readAchievements().toSorted(
    (first, second) => second.count / second.target - first.count / first.target
  );

  const [isAllShown, setIsAllShown] = useState(false);
  const reachedCount = achievements.filter(({ isReached }) => isReached).length;
  const shown = isAllShown ? achievements : achievements.slice(0, FIRST_SHOWN);

  return (
    <section aria-labelledby="achievements-heading" className={styles.section}>
      <Heading as="h2" id="achievements-heading" size="md">
        {t('scoreboard.achievementsTitle')}
      </Heading>

      <Text tone="muted">
        {t('scoreboard.achievementsReached', { count: reachedCount, total: achievements.length })}
      </Text>

      <ul className={styles.achievements}>
        {shown.map(({ count, icon, id, isReached, target }) => (
          <li className={classNames(styles.achievement, isReached && styles.reached)} key={id}>
            <span className={styles.achievementIcon}>
              <Icon name={isReached ? 'check' : icon} size={20} />
            </span>

            <span className={styles.achievementTitle}>{t(`achievements.${id}.title`)}</span>

            <span className={styles.achievementText}>
              {t(`achievements.${id}.text`, { count: target })}
            </span>

            <span className={styles.achievementProgress}>
              {isReached ? (
                t('scoreboard.reached')
              ) : (
                <>
                  <ProgressBar color="var(--sun-500)" value={count / target} />

                  <span>{t('scoreboard.progress', { count, target })}</span>
                </>
              )}
            </span>
          </li>
        ))}
      </ul>

      {!isAllShown && (
        <div className={styles.showAll}>
          <Button onClick={() => setIsAllShown(true)} size="sm" variant="secondary">
            {t('scoreboard.achievementsAll')}
          </Button>
        </div>
      )}
    </section>
  );
}

AchievementList.displayName = 'AchievementList';

export default AchievementList;
