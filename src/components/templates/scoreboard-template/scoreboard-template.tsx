'use client';

import classNames from 'classnames';
import { useState } from 'react';

import Heading from '@/components/atoms/heading/heading';
import AccountInvite from '@/components/molecules/account-invite/account-invite';
import CategoryFilter from '@/components/molecules/category-filter/category-filter';
import { useT } from '@/libraries/contexts/i18n-context';
import { useIsInBrowser } from '@/libraries/hooks/browser/use-browser-value';
import { useFriends } from '@/libraries/hooks/progress/use-friends';
import { usePoints } from '@/libraries/hooks/progress/use-points';
import {
  pointsUnder,
  rankPlayers,
  type ScoreboardFilter,
} from '@/libraries/utilities/progress/scorecard';

import AchievementList from './components/achievement-list';
import CategoryPoints from './components/category-points';
import CompareForm from './components/compare-form';
import FriendRequest from './components/friend-request';
import Leaderboard from './components/leaderboard';
import PlayerLevelCard from './components/player-level-card';
import PointsGuide from './components/points-guide';
import styles from './scoreboard-template.module.scss';

function Scoreboard({ isReady }: { isReady: boolean }) {
  const { t } = useT();
  const [filter, setFilter] = useState<ScoreboardFilter>('all');
  const { byCategory, ledger, playerLevel, total } = usePoints();
  const { addFriend, friends, removeFriend } = useFriends();

  return (
    <>
      <FriendRequest onAccept={addFriend} />

      <PlayerLevelCard playerLevel={playerLevel} total={total} />

      {total > 0 && <AccountInvite />}

      <section aria-labelledby="ranking-heading" className={styles.board}>
        <CategoryFilter label={t('scoreboard.filterLabel')} onChange={setFilter} value={filter} />

        <div className={styles.columns}>
          <div className={styles.panel}>
            <Heading as="h2" id="ranking-heading" size="md">
              {t('scoreboard.rankingTitle')}
            </Heading>

            <Leaderboard
              onRemove={removeFriend}
              players={rankPlayers(byCategory, friends, filter)}
            />

            <CompareForm points={byCategory} />
          </div>

          <div className={styles.panel}>
            <Heading as="h2" size="md">
              {filter === 'all'
                ? t('scoreboard.categoriesTitle')
                : t('scoreboard.gamesTitle', { category: t(`categories.${filter}`) })}
            </Heading>

            <CategoryPoints
              byCategory={byCategory}
              byGame={ledger.byGame}
              filter={filter}
              total={pointsUnder(byCategory, filter)}
            />
          </div>
        </div>
      </section>

      {isReady && <AchievementList />}

      <PointsGuide />
    </>
  );
}

/** The points of this device, by category, beside those of friends who sent their scorecard. */
function ScoreboardTemplate() {
  const { t } = useT();
  const canReadPoints = useIsInBrowser();

  return (
    <div className={styles.root}>
      <Heading as="h1" size="xl">
        {t('scoreboard.title')}
      </Heading>

      {/* Already in the page that is sent. Somebody with points sees it once theirs are read. */}
      <div className={classNames(styles.content, !canReadPoints && styles.waiting)}>
        <Scoreboard isReady={canReadPoints} />
      </div>
    </div>
  );
}

ScoreboardTemplate.displayName = 'ScoreboardTemplate';

export default ScoreboardTemplate;
