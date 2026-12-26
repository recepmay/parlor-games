import type { PointsByCategory, PointsByGame } from '@/libraries/utilities/progress/points';
import type { ScoreboardFilter } from '@/libraries/utilities/progress/scorecard';

import Text from '@/components/atoms/text/text';
import ButtonLink from '@/components/molecules/button-link/button-link';
import PointsList, { type PointsListEntry } from '@/components/molecules/points-list/points-list';
import { collectionHref, collectionOf } from '@/libraries/constants/collections';
import { CATEGORIES, GAMES } from '@/libraries/constants/games';
import { useT } from '@/libraries/contexts/i18n-context';

import styles from '../scoreboard-template.module.scss';

export interface CategoryPointsProps {
  byCategory: PointsByCategory;
  byGame: PointsByGame;
  filter: ScoreboardFilter;
  /** All points under the filter. */
  total: number;
}

const MOST_GAMES = 6;

/** Where the points come from: the categories, or the best games of one category. */
function CategoryPoints({ byCategory, byGame, filter, total }: CategoryPointsProps) {
  const { t } = useT();

  if (filter !== 'all' && total === 0) {
    return (
      <div className={styles.compare}>
        <Text tone="muted">{t('scoreboard.noPoints')}</Text>

        <div className={styles.actions}>
          <ButtonLink href={collectionHref(collectionOf(filter))} variant="secondary">
            {t('scoreboard.chooseGame')}
          </ButtonLink>
        </div>
      </div>
    );
  }

  const categoryEntries = (): PointsListEntry[] =>
    CATEGORIES.map((category) => ({
      color: `var(--cat-${category})`,
      id: category,
      name: t(`categories.${category}`),
      points: byCategory[category],
    }));

  const gameEntries = (): PointsListEntry[] =>
    GAMES.filter(({ category }) => category === filter)
      .map(({ category, slug }) => ({
        color: `var(--cat-${category})`,
        href: `/games/${slug}/`,
        id: slug,
        name: t(`games.${slug}.title`),
        points: byGame[slug] ?? 0,
      }))
      .filter(({ points }) => points > 0)
      .toSorted((first, second) => second.points - first.points)
      .slice(0, MOST_GAMES);

  return <PointsList entries={filter === 'all' ? categoryEntries() : gameEntries()} />;
}

CategoryPoints.displayName = 'CategoryPoints';

export default CategoryPoints;
