'use client';

import Icon from '@/components/atoms/icon/icon';
import NavLink from '@/components/molecules/nav-link/nav-link';
import { useT } from '@/libraries/contexts/i18n-context';
import { usePoints } from '@/libraries/hooks/progress/use-points';

import styles from './points-link.module.scss';

const compactNumber = new Intl.NumberFormat('en', {
  maximumFractionDigits: 1,
  notation: 'compact',
});

/** The points of this device, in the header of every page. It leads to the scoreboard. */
function PointsLink() {
  const { t } = useT();
  const { total } = usePoints();

  return (
    <NavLink
      className={styles.root}
      href="/scoreboard/"
      paths={['/scoreboard/', '/results/']}
      title={t('scoreboard.title')}
    >
      <Icon name="trophy" size={18} />

      <span className="visuallyHidden">{t('scoreboard.title')}</span>

      <span className={styles.count}>{compactNumber.format(total)}</span>
    </NavLink>
  );
}

PointsLink.displayName = 'PointsLink';

export default PointsLink;
