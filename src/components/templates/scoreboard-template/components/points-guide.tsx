import type { GameLength } from '@/libraries/constants/game-lengths';

import Heading from '@/components/atoms/heading/heading';
import Icon from '@/components/atoms/icon/icon';
import { useT } from '@/libraries/contexts/i18n-context';
import {
  BASE_POINTS,
  LEVEL_FACTORS,
  PAID_RESULTS_PER_DAY,
} from '@/libraries/utilities/progress/points';
import { DIFFICULTIES } from '@/types/game';

import styles from '../scoreboard-template.module.scss';

const LENGTHS: readonly GameLength[] = ['chance', 'quick', 'standard', 'long'];

const RULES = ['levels', 'sizes', 'daily', 'outcome', 'help', 'online', 'limit'] as const;

/** What a win is worth, straight from the numbers the points are counted with. */
function PointsGuide() {
  const { t } = useT();

  return (
    <details className={styles.fold}>
      <summary>
        <Heading as="h2" size="md">
          {t('scoreboard.guideTitle')}
        </Heading>

        <Icon name="chevron" size={20} />
      </summary>

      <div className={styles.guide}>
        {/* Can be reached with the keyboard, because it may have to be moved sideways. */}
        <div
          aria-label={t('scoreboard.guideCaption')}
          className={styles.tableRoom}
          role="region"
          // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a part that scrolls has to take the focus
          tabIndex={0}
        >
          <table className={styles.table}>
            <caption className="visuallyHidden">{t('scoreboard.guideCaption')}</caption>

            <thead>
              <tr>
                <th scope="col">{t('scoreboard.guideGame')}</th>

                {DIFFICULTIES.map((level) => (
                  <th key={level} scope="col">
                    {t(`difficulty.${level}`)}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {LENGTHS.map((length) => (
                <tr key={length}>
                  <th scope="row">{t(`scoreboard.lengths.${length}`)}</th>

                  {DIFFICULTIES.map((level) => (
                    <td key={level}>{BASE_POINTS[length] * LEVEL_FACTORS[level]}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <ul className={styles.rules}>
          {RULES.map((rule) => (
            <li key={rule}>{t(`scoreboard.rules.${rule}`, { count: PAID_RESULTS_PER_DAY })}</li>
          ))}
        </ul>
      </div>
    </details>
  );
}

PointsGuide.displayName = 'PointsGuide';

export default PointsGuide;
